// Private, single-operator study relay. Only the relay holds the provider key.
import { timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer as httpServer } from 'node:http'
import { createServer as httpsServer } from 'node:https'
import { isIP } from 'node:net'
import { Failure, maximumBody, respond, supportsModel, validateInput } from './coach.mjs'
import { configuredVoice, tutorSpeech } from './speech.mjs'
import { tutorBodyLimit, respondTutor, validateTutorInput } from './tutor.mjs'
import { consentBodyLimit, consentLedger, openConsentDatabase, receiptId, validateGrant } from './consent.mjs'
export { consentVersion } from './consent.mjs'

function integer(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error('Invalid relay limit or port')
  return n
}

function send(res, status, body) {
  if (res.destroyed || res.writableEnded) return
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 405 && { Allow: res.req.url === '/v1/consent' ? 'POST, DELETE' : 'POST, HEAD' }),
    ...(status === 401 && { 'WWW-Authenticate': 'Bearer' }),
    ...(status >= 400 && { Connection: 'close' })
  })
  res.end(res.req.method === 'HEAD' ? undefined : JSON.stringify(body))
}

async function readInput(req, max, validate) {
  const chunks = []
  let size = 0
  // Keep the socket alive long enough to return a 413 on a chunked upload.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > max) throw new Failure(413, 'too_large')
    chunks.push(chunk)
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size))
    return validate(JSON.parse(text), text)
  } catch {
    throw new Failure(400, 'invalid_request')
  }
}

export async function startRelay({
  token, key, model, request, host = '127.0.0.1', port = 49177, tls,
  limit = 60, perMinute = 20, concurrency = 2, consentDB, voice
} = {}) {
  if (typeof key !== 'string' || !key.trim() || /\s/.test(key) ||
      typeof token !== 'string' || !/^[a-zA-Z0-9_-]{32,128}$/.test(token) || token.startsWith('sk-') || token === key)
    throw new Error('Configure a provider key and a separate random relay token')
  if (host === 'localhost') host = '127.0.0.1'
  if (!isIP(host)) throw new Error('Use an explicit IP address')
  const loopback = host === '127.0.0.1' || host === '::1'
  if ((!loopback || tls) && !(tls?.cert && tls?.key)) throw new Error('TLS certificate and key required')
  integer(port, 0, 65535)
  integer(limit, 1, 600)
  integer(perMinute, 1, 120)
  integer(concurrency, 1, 4)

  if (voice && (voice.key===key || voice.key===token)) throw Error('Use distinct voice credentials')
  const speech=voice ? tutorSpeech(voice) : null
  const options = {
    maxHeaderSize: 8192, headersTimeout: 6_000, requestTimeout: 12_000,
    connectionsCheckingInterval: 1_000, keepAliveTimeout: 4_000
  }
  const server = tls
    ? httpsServer({ ...options, cert: tls.cert, key: tls.key, minVersion: 'TLSv1.2' })
    : httpServer(options)
  server.once('close',()=>speech?.forget())
  server.maxConnections = 24
  server.maxRequestsPerSocket = 50
  const db = consentDB ?? openConsentDatabase()
  let ledger
  try {
    ledger = consentLedger(db, token)
  } catch (error) {
    if (!consentDB) db.close()
    throw error
  }
  if (!consentDB) server.once('close', () => db.close())
  const expected = Buffer.from('Bearer ' + token)
  const recent = []
  const active = new Set()
  // At most one UUID per spent turn, scoped to this private, capped relay.
  // Never cache the learner's text or a response for an accidental retry.
  const tutorTurns = new Set()
  let latestTutorID=null
  let spent = 0

  function limitingReason(now) {
    while (recent.length && now - recent[0] >= 60_000) recent.shift()
    if (spent >= limit) return 'limit_reached'
    if (recent.length >= perMinute) return 'rate_limited'
    return null
  }

  async function handle(req, res) {
    const fail = (status, error) => send(res, status, { error })
    const consent = req.url === '/v1/consent'
    const tutor = req.url === '/v1/tutor'
    const sound=req.url==='/v1/tutor/speech'
    const selected=req.headersDistinct['x-luvani-voice']
    const choice=selected?.length===1 ? selected[0] : null
    if (!consent && !tutor && !sound && req.url !== '/v1/echo') return fail(404, 'not_found')
    if (req.method !== 'POST' && req.method !== (consent ? 'DELETE' : 'HEAD')) return fail(405, 'method_not_allowed')
    if (req.headers.origin !== undefined) return fail(403, 'origin_disallowed')
    const presented = Buffer.from(req.headers.authorization ?? '')
    if (req.headersDistinct.authorization?.length !== 1 || presented.length !== expected.length ||
        !timingSafeEqual(presented, expected)) return fail(401, 'unauthorized')
    const ids = req.headersDistinct['x-luvani-receipt']
    const receipt = ids?.length === 1 ? receiptId(ids[0]) : null
    const turns = req.headersDistinct['x-luvani-turn']
    const turnID = (tutor || sound) && turns?.length === 1 ? receiptId(turns[0]) : null
    if (!consent) {
      // No body, 100 Continue or model reservation until the ticket passes.
      if (req.method === 'POST' && (!receipt || !ledger.allows(receipt))) return fail(403, 'consent_required')
      if (sound && (req.method!=='POST' || !speech || !turnID || !choice)) return fail(503,'voice_unavailable')
      if (tutor && req.method === 'POST') {
        if (!turnID || turnID === receipt) return fail(400, 'invalid_turn')
        if (tutorTurns.has(turnID)) return fail(409, 'duplicate_turn')
      }
      if (!supportsModel(model)) return fail(503, 'model_unavailable')
      if (active.size >= concurrency && !(tutor && req.method==='POST' && active.size===concurrency &&
          [...active].some(t=>t.sound && t.receipt===receipt))) return fail(429, 'busy')
      const limited = !sound && limitingReason(performance.now())
      if (limited) return fail(429, limited)
    }
    // Pairing and withdrawal never spend a turn. Withdrawal stays available
    // during uploads and provider calls, even at the model or budget limit.
    if (req.method === 'HEAD' || req.method === 'DELETE') {
      if (req.headers.expect !== undefined || req.headers['transfer-encoding'] !== undefined ||
          Number(req.headers['content-length'] ?? 0) !== 0) return fail(400, 'unexpected_body')
      if (req.method === 'DELETE') {
        if (!receipt) return fail(400, 'invalid_receipt')
        for (const turn of active) if (turn.receipt === receipt) turn.cancel()
        speech?.forget(receipt)
        ledger.withdraw(receipt)
      }
      return send(res, 204)
    }
    if (req.headersDistinct['content-type']?.length !== 1 ||
        !/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(req.headers['content-type']) ||
        req.headers['content-encoding'] !== undefined) return fail(415, 'json_required')
    const max = sound ? 2 : consent ? consentBodyLimit : tutor ? tutorBodyLimit : maximumBody
    if (Number(req.headers['content-length']) > max) return fail(413, 'too_large')
    if (req.headers.expect) res.writeContinue()
    if (consent) {
      const id = await readInput(req, max, validateGrant)
      if (res.destroyed) return
      const unchanged=ledger.allows(id)
      if (!ledger.grant(id)) return fail(409, 'receipt_withdrawn')
      if (!unchanged) speech?.forget()
      for (const turn of active) if (turn.receipt !== id) turn.cancel()
      return send(res, 204)
    }

    const controller = new AbortController()
    res.once('close', () => { if (!res.writableEnded) controller.abort() })
    const turn = {
      receipt, sound,
      cancel(superseded=false) {
        active.delete(turn)
        controller.abort()
        if (superseded) fail(409, 'voice_superseded')
        else fail(403, 'consent_required')
      }
    }
    active.add(turn)
    try {
      if (sound) {
        await readInput(req,max,(_,raw)=>{ if(raw!=='{}') throw new Failure(400,'invalid_request') })
        if(res.destroyed || controller.signal.aborted || !ledger.allows(receipt)) return turn.cancel()
        const bytes=await speech.speak(turnID,receipt,choice,controller.signal)
        if(res.destroyed || controller.signal.aborted || !ledger.allows(receipt)) return turn.cancel()
        res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'no-store',
          'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff'})
        return res.end(bytes)
      }
      const input = await readInput(req, max, tutor ? validateTutorInput : validateInput)
      if (res.destroyed || controller.signal.aborted) return
      // Recheck synchronously after the upload. Concurrent uploads cannot
      // claim the same final turn. A failed provider attempt still costs a turn.
      if (!ledger.allows(receipt)) return turn.cancel()
      if (tutor && tutorTurns.has(turnID)) return fail(409, 'duplicate_turn')
      const now = performance.now()
      const reason = limitingReason(now)
      if (reason) return fail(429, reason)
      recent.push(now)
      spent++
      if (tutor) {
        latestTutorID=turnID
        for (const earlier of active) if(earlier.sound && earlier.receipt===receipt) earlier.cancel(true)
        tutorTurns.add(turnID)
        speech?.forget(receipt)
      }
      const reply = await (tutor ? respondTutor : respond)(input, { key, model, request, signal: controller.signal })
      if (controller.signal.aborted || !ledger.allows(receipt)) return turn.cancel()
      if(tutor && choice && latestTutorID===turnID) speech?.prepare(turnID,receipt,choice,reply.reply)
      send(res, 200, reply)
    } finally {
      active.delete(turn)
    }
  }
  function dispatch(req, res) {
    handle(req, res).catch(error => {
      if (error instanceof Failure) send(res, error.status, { error: error.message })
      else send(res, 503, { error: 'unavailable' })
    })
  }
  server.on('request', dispatch)
  server.on('checkContinue', dispatch)
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen({ host, port }, () => {
      server.off('error', reject)
      resolve()
    })
  }).catch(error => {
    if (!consentDB) db.close()
    throw error
  })
  return server
}

if (import.meta.main) {
  try {
    const env = process.env
    const tls = env.ECHO_TLS_CERT || env.ECHO_TLS_KEY
      ? { cert: readFileSync(env.ECHO_TLS_CERT), key: readFileSync(env.ECHO_TLS_KEY) }
      : undefined
    const server = await startRelay({
      key: env.OPENAI_API_KEY, token: env.ECHO_TOKEN, model: env.ECHO_MODEL,
      host: env.ECHO_HOST, port: Number(env.ECHO_PORT ?? 49177),
      limit: Number(env.ECHO_LIMIT ?? 60), tls, voice: configuredVoice(env)
    })
    console.log('Ask Écho relay listening on port', server.address().port)
  } catch {
    console.error('Ask Écho relay unavailable. Check credentials, limits, bind address, port, TLS and private consent storage.')
    process.exitCode = 1
  }
}
