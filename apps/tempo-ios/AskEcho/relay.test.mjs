// Every outbound model call is replaced with a test double. HTTP stays on loopback.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { request as http } from 'node:http'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, readFileSync, rmSync, statSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defaultModel, endpoint, maximumBody } from './coach.mjs'
import { consentVersion, startRelay } from './relay.mjs'
import { consentBodyLimit, openConsentDatabase } from './consent.mjs'

const token = 'test_' + randomBytes(32).toString('base64url')
const key = randomBytes(32).toString('base64url')
const input = { question: 'What is this?', subject: '', confirmed: false, history: [] }
const reply = { kind: 'answer', subject: 'computer mouse', french: 'Une souris',
  english: 'A computer mouse', note: '', nextQuestion: 'Can you use it in an example?' }
const response = (text = JSON.stringify(reply)) => Response.json({
  status: 'completed',
  output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }]
})
const receipt = randomUUID()
const header = 'X-Luvani-Receipt'
const consentPath = '/v1/consent'
const grantBody = { version: consentVersion, ageConfirmed: true, aiConsent: true, receipt }
const credentials = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', [header]: receipt }

async function setup(t, config = {}) {
  const calls = []
  const { request = () => response(), optedIn = true, consentDB = new DatabaseSync(':memory:'), ...options } = config
  const server = await startRelay({
    token, key, port: 0, limit: 60, consentDB, ...options,
    request: (...args) => { calls.push(args); return request(...args) }
  })
  t.after(() => {
    server.close()
    server.closeAllConnections()
    if (!config.consentDB && consentDB.isOpen) consentDB.close()
  })
  const { address: host, port } = server.address()
  assert.equal(host, '127.0.0.1')
  function post({ body = JSON.stringify(input), headers = {}, path = '/v1/echo', method = 'POST' } = {}) {
    return new Promise((resolve, reject) => {
      const actual = { Authorization: 'Bearer ' + (options.token ?? token), 'Content-Type': 'application/json',
        ...(path === '/v1/echo' && method === 'POST' && { [header]: receipt }), ...headers }
      if (actual[header] === undefined) delete actual[header]
      const req = http({ host, port, path, method, headers: actual, agent: false }, res => {
        let text = ''
        res.setEncoding('utf8')
        res.on('data', chunk => { text += chunk })
        res.on('error', reject)
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: method==='HEAD' || res.statusCode===204 ? text : JSON.parse(text) })
          } catch (err) { reject(err) }
        })
      })
      req.on('error', reject)
      req.end(body)
    })
  }
  const head = (headers={}) => post({method:'HEAD',body:'',headers})
  const grant = (patch = {}, headers = {}) =>
    post({ path: consentPath, body: JSON.stringify({ ...grantBody, ...patch }), headers })
  const withdraw = (id = receipt, headers = {}) =>
    post({ path: consentPath, method: 'DELETE', body: '', headers: { [header]: id, ...headers } })
  if (optedIn) assert.equal((await grant()).status, 204)
  return { host, port, calls, post, head, grant, withdraw, consentDB }
}

test('fails closed on missing key, shared credentials, invalid limits and cleartext network binding', async () => {
  for (const patch of [{ key: '' }, { token: '' }, { token: key }, { token: 'too-short' }, {token:'sk-'+token},
    { token: token + ' ' }, { host: '0.0.0.0' }, { host: '::' }, { host: '192.0.2.10' },
    { tls: {} }, { limit: Infinity }, { perMinute: 0 }, { limit: 0 }, { concurrency: 5 }, { port: NaN }])
    await assert.rejects(startRelay({ token, key, port: 0, limit: 60, ...patch }))
})

test('requires an explicit turn cap before starting the relay', async () => {
  const db = new DatabaseSync(':memory:')
  let server
  try {
    await assert.rejects(async () => {
      server = await startRelay({ token, key, port: 0, consentDB: db })
    }, /Invalid relay limit or port/)
  } finally {
    server?.close()
    db.close()
  }
})

test('forwards one validated turn without caller credentials and returns the direct JSON reply', async t => {
  const { post, calls } = await setup(t)
  const answer = await post({ headers: { 'Content-Type': 'application/json; charset=utf-8' } })
  assert.equal(answer.status, 200)
  assert.deepEqual(answer.body, reply)
  assert.equal(answer.headers['cache-control'], 'no-store')
  assert.equal(answer.headers['access-control-allow-origin'], undefined)
  assert.equal(calls.length, 1)
  const [url, options] = calls[0]
  assert.equal(url, endpoint)
  assert.equal(options.headers.Authorization, 'Bearer ' + key)
  assert.equal(options.redirect, 'error')
  assert.equal(options.body.includes(token), false)
  assert.equal(JSON.stringify(options).includes(receipt), false)
  assert.equal(JSON.stringify(options).includes(consentVersion), false)
  const payload = JSON.parse(options.body)
  assert.equal(payload.model, defaultModel)
  assert.equal(payload.store, false)
  assert.equal(payload.tools, undefined)
})

test('rejects browser origins, repeated credentials, arbitrary paths and bad content types before dispatch', async t => {
  const { post, calls } = await setup(t)
  for (const [options, expected] of [
    [{ headers: { Authorization: '' } }, 401],
    [{ headers: { Authorization: 'Bearer ' + key } }, 401],
    [{ headers: { Authorization: [credentials.Authorization, credentials.Authorization] } }, 401],
    [{ headers: { Origin: 'null' } }, 403],
    [{ headers: { 'Content-Type': 'text/plain' } }, 415],
    [{ headers: { 'Content-Encoding': 'gzip' } }, 415],
    [{ method: 'OPTIONS', body: '' }, 405],
    [{ path: '/v1/echo?debug=1' }, 404]
  ]) {
    const result = await post(options)
    assert.equal(result.status, expected)
    assert.equal(result.headers['access-control-allow-origin'], undefined)
  }
  assert.equal(calls.length, 0)
})

test('limits declared and chunked bytes, requires UTF-8 and rejects malformed inputs without charging', async t => {
  const { post, calls } = await setup(t, { limit: 1 })
  const huge = ' '.repeat(maximumBody + 1)
  const malformed = Buffer.concat([Buffer.from('{"question":"'), Buffer.from([0xff]),
    Buffer.from('","subject":"","confirmed":false,"history":[]}')])
  for (const body of ['{', malformed, 'null', JSON.stringify({ ...input, model: 'override' }),
    JSON.stringify({ ...input, image: 'https://example.org/not-an-image' })]) {
    assert.equal((await post({ body })).status, 400)
  }
  assert.equal((await post({ body: '{}', headers: { 'Content-Length': huge.length } })).status, 413)
  assert.equal((await post({ body: huge, headers: { 'Transfer-Encoding': 'chunked' } })).status, 413)
  assert.equal(calls.length, 0)
  assert.equal((await post()).status, 200)
})

test('does not return provider error text, malformed answers, redirects or generic repeat responses', async t => {
  const secretText = 'simulated private content'
  const attempts = [
    () => { throw new Error(secretText) },
    () => new Response(secretText, { status: 302 }),
    () => new Response(secretText, { status: 401 }),
    () => new Response(secretText),
    () => response(secretText),
    () => response(JSON.stringify({ ...reply, french: '' })),
    () => response(JSON.stringify({ ...reply, english: 'Can I use this?' }))
  ]
  const { post, calls } = await setup(t, { request: () => attempts[calls.length - 1]() })
  for (let i = 0; i < attempts.length; ++i) {
    const r = await post({ body: JSON.stringify({ ...input, question: 'Use this in an example.' }) })
    assert.equal(r.status, 502)
    assert.equal(JSON.stringify(r.body).includes(secretText), false)
    assert.equal(calls.length, i + 1)
  }
})

test('provider limit consumes the call, no automatic retries or budget reset on failure', async t => {
  const { post, calls } = await setup(t, { limit: 1, request: () => new Response('', { status: 429 }) })
  assert.equal((await post()).status, 429)
  assert.deepEqual((await post()).body, { error: 'limit_reached' })
  assert.equal(calls.length, 1)
})

test('enforces the rolling request rate', async t => {
  const { post, calls } = await setup(t, { perMinute: 1 })
  assert.equal((await post()).status, 200)
  assert.deepEqual((await post()).body, { error: 'rate_limited' })
  assert.equal(calls.length, 1)
})

test('two in-progress uploads cannot both spend the last call', { timeout: 5000 }, async t => {
  const { host, port, calls } = await setup(t, { concurrency: 2, limit: 1 })
  const body = JSON.stringify(input)
  const requests = Array.from({ length: 2 }, () => {
    const req = http({ host, port, path: '/v1/echo', method: 'POST', agent: false,
      headers: { ...credentials, Expect: '100-continue', 'Content-Length': Buffer.byteLength(body) } })
    const ready = once(req, 'continue')
    const status = once(req, 'response').then(([res]) => { res.resume(); return res.statusCode })
    req.flushHeaders()
    return { req, ready, status }
  })
  await Promise.all(requests.map(item => item.ready))
  for (const item of requests) item.req.end(body)
  const statuses = await Promise.all(requests.map(item => item.status))
  assert.deepEqual(statuses.sort(), [200, 429])
  assert.equal(calls.length, 1)
})

test('an unapproved model never falls through to another provider call', async t => {
  const { post, calls, head } = await setup(t, { model: 'unapproved' })
  assert.equal((await head()).status,503)
  assert.equal((await post()).status, 503)
  assert.equal(calls.length, 0)
})

test('disconnect aborts in-flight requests, frees the concurrency slot and preserves the spend limit', { timeout: 5000 }, async t => {
  const launched = Promise.withResolvers()
  const finished = Promise.withResolvers()
  const { host, port, post, calls, head } = await setup(t, {
    concurrency: 1, limit: 2,
    request: async (_, { signal }) => {
      if (calls.length > 1) return response()
      launched.resolve()
      await once(signal, 'abort')
      finished.resolve()
      throw signal.reason
    }
  })
  const first = http({ host, port, path: '/v1/echo', method: 'POST', headers: credentials, agent: false })
  first.on('error', () => {})
  first.end(JSON.stringify(input))
  await launched.promise
  assert.equal((await head()).status,429)
  assert.deepEqual((await post()).body, { error: 'busy' })
  first.destroy()
  await finished.promise
  assert.equal((await head()).status,204)
  assert.equal((await post()).status, 200)
  assert.deepEqual((await post()).body, { error: 'limit_reached' })
  assert.equal(calls.length, 2)
})

test('HEAD authenticates the relay with no payload, provider call, reservation or cache', async t=>{
  const { post, head, calls } = await setup(t,{limit:1})
  for(const [headers,expected] of [
    [{Authorization:''},401],
    [{Authorization:'Bearer '+key},401],
    [{Authorization:[credentials.Authorization,credentials.Authorization]},401],
    [{Origin:'null'},403],
    [{'Content-Length':'1'},400],
    [{},204],
    [{},204]
  ]){
    const result=await head(headers)
    assert.equal(result.status,expected)
    assert.equal(result.body,'')
    assert.equal(result.headers['cache-control'],'no-store')
    assert.equal(result.headers['access-control-allow-origin'],undefined)
  }
  assert.equal(calls.length,0)
  assert.equal((await post()).status,200)
  assert.equal((await head()).status,429)
  assert.equal(calls.length,1)
})

test('unknown operation, stale answer, then explicit retry with dialogue uses a single call per valid POST',async t=>{
  const dialogue={...reply, french:'Vous voulez essayer la souris ?\nOui, merci.',
    english:'Would you like to try the mouse?\nYes, thanks.',nextQuestion:''}
  const {post,calls,head}=await setup(t,{perMinute:2,request:()=>response(JSON.stringify(calls.length===1 ? reply : dialogue))})
  const body = intent => JSON.stringify({...input,question:'What conversation can I add to this if someone asks me?',
    history:[{question:input.question,answer:reply.french+' / '+reply.english}],intent})
  assert.equal((await post({body:body('unknown')})).status,400)
  assert.equal(calls.length,0)
  const bad=await post({body:body('dialogue')})
  assert.equal(bad.status,502)
  assert.deepEqual(bad.body,{error:'unusable_answer'})
  assert.equal(calls.length,1)
  assert.equal((await head()).status,204)
  const retried=await post({body:body('dialogue')})
  assert.equal(retried.status,200)
  assert.deepEqual(retried.body,dialogue)
  assert.equal(calls.length,2)
  assert.equal((await head()).status,429)
})

test('only exact, authenticated current age and AI opt-in can create a receipt', async t => {
  assert.equal(consentVersion, 'luvani-ai-2026-12-v3')
  const { post, head, grant, withdraw, calls, consentDB } = await setup(t, { optedIn: false, limit: 1 })
  assert.equal((await head()).status, 204)
  for (const [headers, status] of [
    [{ Authorization: '' }, 401], [{ Authorization: 'Bearer ' + key }, 401],
    [{ Authorization: [credentials.Authorization, credentials.Authorization] }, 401],
    [{ Origin: 'null' }, 403]
  ]) {
    assert.equal((await grant({}, headers)).status, status)
    assert.equal((await withdraw(receipt, headers)).status, status)
  }
  for (const patch of [
    { version: undefined }, { version: 'expired' }, { ageConfirmed: undefined }, { ageConfirmed: false },
    { ageConfirmed: 1 }, { aiConsent: undefined }, { aiConsent: false }, { aiConsent: 'true' },
    { prompt: 'forbidden' }, { receipt: null }, { receipt: undefined }, { receipt: [receipt] },
    { receipt: '00000000-0000-0000-0000-000000000000' }, { receipt: receipt + ' ' }
  ]) assert.equal((await grant(patch)).status, 400)
  for (const body of ['{', 'null', '[]', Buffer.from([0xff]),
    '{"aiConsent":false,' + JSON.stringify(grantBody).slice(1)])
    assert.equal((await post({ path: consentPath, body })).status, 400)
  assert.equal((await grant({}, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await grant({}, { 'Content-Encoding': 'gzip' })).status, 415)
  for (const headers of [{}, { 'Transfer-Encoding': 'chunked' }])
    assert.equal((await post({ path: consentPath, body: ' '.repeat(consentBodyLimit + 1), headers })).status, 413)
  for (const value of [undefined, '', 'bad', [receipt, receipt]])
    assert.equal((await withdraw(receipt, { [header]: value })).status, 400)
  assert.equal((await post({ path: consentPath, method: 'DELETE', body: 'x',
    headers: { [header]: receipt, 'Content-Length': 1 } })).status, 400)
  assert.equal((await post({ path: consentPath, method: 'HEAD', body: '' })).status, 405)
  assert.equal(consentDB.prepare('SELECT COUNT(*) AS n FROM consent').get().n, 0)
  assert.equal((await post()).status, 403)
  const r = await grant()
  assert.equal(r.status, 204)
  assert.equal(r.body, '')
  assert.equal(r.headers['cache-control'], 'no-store')
  assert.equal((await grant({ receipt: receipt.toUpperCase() })).status, 204)
  assert.equal(consentDB.prepare('SELECT COUNT(*) AS n FROM consent').get().n, 1)
  assert.equal(calls.length, 0)
  assert.equal((await post()).status, 200)
  assert.equal((await withdraw()).status, 204)
  assert.equal((await post()).status, 403)
  assert.equal(calls.length, 1)
})

test('receipt is mandatory before parsing the inference body and never supplied by the body', async t => {
  const { calls, post, head, consentDB } = await setup(t, { limit: 1 })
  const body = JSON.stringify({ ...input, ...grantBody })
  for (const value of [undefined, '', randomUUID(), [receipt, receipt]]) {
    const r = await post({ headers: { [header]: value }, body })
    assert.equal(r.status, 403)
    assert.deepEqual(r.body, { error: 'consent_required' })
  }
  assert.equal((await post({ body })).status, 400)
  assert.equal((await post({ headers: { [header]: undefined }, body: '{' })).status, 403)
  assert.equal(calls.length, 0)
  assert.equal((await head()).status, 204)
  assert.equal((await post({ headers: { [header]: receipt.toUpperCase() } })).status, 200)
  consentDB.exec("UPDATE consent SET version = 'old'")
  assert.equal((await post()).status, 403)
  assert.equal(calls.length, 1)
})

test('ticket rotation isolates matching UUIDs, including revocation and supersession', async t => {
  const one = await setup(t)
  const two = await setup(t, { token: 'other_' + token, consentDB: one.consentDB, optedIn: false })
  assert.equal((await two.post()).status, 403)
  assert.equal((await two.grant()).status, 204)
  assert.equal((await one.withdraw()).status, 204)
  assert.equal((await one.withdraw()).status, 204)
  assert.equal((await one.grant()).status, 409)
  assert.equal((await two.post()).status, 200)
  const fresh = randomUUID()
  assert.equal((await two.grant({ receipt: fresh })).status, 204)
  assert.equal((await two.post()).status, 403)
  assert.equal((await two.grant()).status, 409)
  assert.equal((await two.withdraw()).status, 204)
  assert.equal((await two.post({ headers: { [header]: fresh } })).status, 200)
  assert.equal((await one.post({ headers: { [header]: fresh } })).status, 403)
  assert.equal(one.calls.length, 0)
  assert.equal(two.calls.length, 2)
})

function pendingUpload({ host, port }, path = '/v1/echo') {
  const body = JSON.stringify(path === consentPath ? grantBody : input)
  const req = http({ host, port, path, method: 'POST', agent: false,
    headers: { ...credentials, Expect: '100-continue', 'Content-Length': Buffer.byteLength(body) } })
  const ready = once(req, 'continue')
  const status = once(req, 'response').then(([res]) => { res.resume(); return res.statusCode })
  req.flushHeaders()
  return { ready, status, send: () => req.end(body) }
}

test('deny before 100 Continue, persist withdrawal before delayed grant, then require a fresh UUID',
  { timeout: 5000 }, async t => {
    const ctx = await setup(t, { optedIn: false, limit: 1 })
    const denied = pendingUpload(ctx)
    assert.equal(await Promise.race([denied.ready, denied.status]), 403)
    const late = pendingUpload(ctx, consentPath)
    await late.ready
    assert.equal((await ctx.withdraw()).status, 204)
    late.send()
    assert.equal(await late.status, 409)
    assert.equal((await ctx.post()).status, 403)
    assert.equal(ctx.calls.length, 0)
    const fresh = randomUUID()
    assert.equal((await ctx.grant({ receipt: fresh })).status, 204)
    assert.equal((await ctx.post({ headers: { [header]: fresh } })).status, 200)
  })

test('withdrawal interrupts an open upload and the dispatch check rejects a stale version without spend',
  { timeout: 5000 }, async t => {
    for (const action of ['withdraw', 'version']) {
      const ctx = await setup(t, { concurrency: 1, limit: 1 })
      const upload = pendingUpload(ctx)
      await upload.ready
      if (action === 'withdraw') assert.equal((await ctx.withdraw()).status, 204)
      else {
        ctx.consentDB.exec("UPDATE consent SET version = 'old'")
        upload.send()
      }
      assert.equal(await upload.status, 403)
      assert.equal(ctx.calls.length, 0)
      assert.equal((await ctx.head()).status, 204)
    }
  })

test('withdrawal or replacement interrupts pending replies, suppresses late data and preserves spent turns',
  { timeout: 5000 }, async t => {
    for (const action of ['withdraw', 'replace', 'version']) {
      const launched = Promise.withResolvers()
      const late = Promise.withResolvers()
      const ctx = await setup(t, { concurrency: 1, limit: 1, request: (_, { signal }) => {
        launched.resolve(signal)
        return late.promise
      } })
      const pending = ctx.post()
      const signal = await launched.promise
      if (action === 'version') {
        ctx.consentDB.exec("UPDATE consent SET version = 'old'")
        late.resolve(response())
      } else {
        const result = action === 'withdraw' ? await ctx.withdraw() : await ctx.grant({ receipt: randomUUID() })
        assert.equal(result.status, 204)
        assert.ok(signal.aborted)
      }
      const suppressed = await pending
      assert.equal(suppressed.status, 403)
      assert.deepEqual(suppressed.body, { error: 'consent_required' })
      late.resolve(response())
      assert.equal((await ctx.head()).status, 429)
      assert.equal(ctx.calls.length, 1)
    }
  })

test('private disk ledger persists grants and tombstones across restarts without private text or keys', async t => {
  const root = mkdtempSync(join(tmpdir(), 'luvani-relay-test-'))
  const dir = join(root, 'private')
  const file = join(dir, 'consent.sqlite')
  const open = async () => {
    const consentDB = openConsentDatabase(dir)
    t.after(() => { if (consentDB.isOpen) consentDB.close() })
    return setup(t, { consentDB, optedIn: false })
  }
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const first = await open()
  assert.equal(statSync(dir).mode & 0o777, 0o700)
  assert.equal(statSync(file).mode & 0o777, 0o600)
  assert.equal((await first.grant()).status, 204)
  first.consentDB.close()
  const second = await open()
  assert.equal((await second.post()).status, 200)
  assert.equal((await second.withdraw()).status, 204)
  second.consentDB.close()
  const third = await open()
  assert.equal((await third.grant()).status, 409)
  assert.equal((await third.post()).status, 403)
  third.consentDB.close()
  const bytes = readFileSync(file)
  for (const privateValue of [token, key, receipt, input.question, reply.subject, reply.french])
    assert.equal(bytes.includes(privateValue), false)
  chmodSync(file, 0o644)
  assert.throws(() => openConsentDatabase(dir), /Private consent file/)
  chmodSync(dir, 0o755)
  assert.throws(() => openConsentDatabase(dir), /Private consent directory/)
})

test('an unavailable ledger fails closed without dispatch or sensitive errors', async t => {
  const ctx = await setup(t)
  ctx.consentDB.close()
  for (const operation of [ctx.grant, ctx.post, ctx.withdraw]) {
    const result = await operation()
    assert.equal(result.status, 503)
    assert.deepEqual(result.body, { error: 'unavailable' })
  }
  assert.equal(ctx.calls.length, 0)
})

test('a failed withdrawal write still stops local work and requires retry for acknowledgement',
  { timeout: 5000 }, async t => {
    const launched = Promise.withResolvers()
    const late = Promise.withResolvers()
    const ctx = await setup(t, { request: (_, { signal }) => {
      launched.resolve(signal)
      return late.promise
    } })
    const pending = ctx.post()
    const signal = await launched.promise
    ctx.consentDB.exec('PRAGMA query_only = ON')
    assert.equal((await ctx.withdraw()).status, 503)
    assert.ok(signal.aborted)
    late.resolve(response())
    assert.equal((await pending).status, 403)
    ctx.consentDB.exec('PRAGMA query_only = OFF')
    assert.equal((await ctx.post()).status, 403)
    assert.equal((await ctx.grant()).status, 409)
    assert.equal((await ctx.withdraw()).status, 204)
    assert.equal((await ctx.grant()).status, 409)
    assert.equal(ctx.calls.length, 1)
  })

const tutorPath='/v1/tutor'
const turnHeader='X-Luvani-Turn'
const learner={scene:0,level:0,text:'Un petit expresso, merci.',mode:'typed',assisted:false,history:[]}
const coaching={
  reply:'Sur place ou à emporter ?',meaning:'For here or to go?',feedback:'Expresso works for a short coffee.',
  correction:'',translation:'',verdict:'matched',focus:'vocabulary',evidence:'Un petit expresso'
}
const tutorResponse=()=>response(JSON.stringify(coaching))
function tutorRequest(id=randomUUID(), body=JSON.stringify(learner),headers={}) {
  return {path:tutorPath,body,headers:{[header]:receipt,[turnHeader]:id,...headers}}
}
function tutorUpload({host,port},id) {
  const body=JSON.stringify(learner)
  const req=http({host,port,path:tutorPath,method:'POST',agent:false,
    headers:{...credentials, [turnHeader]:id, Expect:'100-continue','Content-Length':Buffer.byteLength(body)}})
  const ready=once(req,'continue')
  const status=once(req,'response').then(([res])=>{res.resume();return res.statusCode})
  req.flushHeaders()
  return {ready,status,send:()=>req.end(body)}
}

test('tutor shares the original rate and budget caps, leaves the ledger free of conversation and pairs v3 only',async t=>{
  const {calls,post,grant,withdraw,consentDB}=await setup(t,{optedIn:false,limit:2,
    request:(_,options)=>JSON.parse(options.body).text.format.name==='french_conversation_turn'?tutorResponse():response()})
  assert.equal((await post({path:tutorPath,method:'HEAD',body:''})).status,204)
  assert.equal((await grant({version:'luvani-ai-2026-12-v2'})).status,400)
  assert.equal((await post(tutorRequest())).status,403)
  assert.equal((await grant()).status,204)
  const id=randomUUID()
  const r=await post(tutorRequest(id))
  assert.equal(r.status,200)
  assert.deepEqual(r.body,{...coaching,eligible:true})
  assert.equal(r.headers['cache-control'],'no-store')
  assert.equal(r.headers['access-control-allow-origin'],undefined)
  for(const marker of [token,receipt,id,consentVersion,'assisted','typed']) assert.ok(!calls[0][1].body.includes(marker))
  const persisted=JSON.stringify(consentDB.prepare('SELECT * FROM consent').all())
  for(const marker of [token,receipt,id,learner.text,coaching.reply]) assert.ok(!persisted.includes(marker))
  assert.equal((await post(tutorRequest(id.toUpperCase()))).status,409)
  assert.equal((await post()).status,200)
  assert.equal((await post(tutorRequest())).status,429)
  assert.equal((await post()).status,429)
  assert.equal(calls.length,2)
  assert.equal((await withdraw()).status,204)
  assert.equal((await post(tutorRequest())).status,403)
})

test('malformed tutor turns, stale grants, browser requests and caller overrides cost nothing',async t=>{
  const {post,calls}=await setup(t,{limit:1,request:tutorResponse})
  const id=randomUUID()
  for(const [req,status] of [
    [{path:tutorPath,body:'{}'},403],
    [{path:tutorPath,body:'{}',headers:credentials},400],
    [tutorRequest(id,'{',{Authorization:''}),401],[tutorRequest(id,'{',{Origin:'null'}),403],
    [tutorRequest(id,'{',{[header]:[receipt,receipt]}),403],
    [tutorRequest(id,'{',{[header]:randomUUID()}),403],
    [tutorRequest(receipt),400],[tutorRequest('bad'),400],[tutorRequest([id,id]),400],
    [tutorRequest(id,'{',{'Content-Type':'text/plain'}),415],
    [tutorRequest(id,Buffer.from([0xff,0xfe])),400],
    [tutorRequest(id,' '.repeat(24*1024+1)),413],
    [tutorRequest(id,' '.repeat(24*1024+1),{'Transfer-Encoding':'chunked'}),413],
    [tutorRequest(id,JSON.stringify({...learner,model:'mine'})),400],
    [tutorRequest(id,'{"assisted":true,'+JSON.stringify(learner).slice(1)),400],
    [tutorRequest(id,JSON.stringify(input)),400],
    [{...tutorRequest(id),path:'/v1/tutor?op=score'},404],
    [{...tutorRequest(id),method:'DELETE'},405]
  ]) assert.equal((await post(req)).status,status)
  assert.equal(calls.length,0)
  assert.equal((await post(tutorRequest(id))).status,200)
  assert.equal(calls.length,1)
})

test('simultaneous uploads with the same turn ID spend one turn, including across upper/lower case', {timeout:5000}, async t=>{
  const ctx=await setup(t,{request:tutorResponse,concurrency:2})
  const id=randomUUID()
  const a=tutorUpload(ctx,id), b=tutorUpload(ctx,id.toUpperCase())
  await Promise.all([a.ready,b.ready])
  a.send()
  b.send()
  assert.deepEqual((await Promise.all([a.status,b.status])).sort(),[200,409])
  assert.equal(ctx.calls.length,1)
})

test('tutor withdrawal before upload, at dispatch and while pending suppresses replies and aborts the provider', {timeout:5000},async t=>{
  const ctx=await setup(t,{optedIn:false,limit:1})
  const a=tutorUpload(ctx,randomUUID())
  assert.equal(await Promise.race([a.ready,a.status]),403)
  assert.equal((await ctx.grant()).status,204)
  const b=tutorUpload(ctx,randomUUID())
  await b.ready
  assert.equal((await ctx.withdraw()).status,204)
  assert.equal(await b.status,403)
  assert.equal(ctx.calls.length,0)
  for(const action of ['withdraw','replace','version']) {
    const started=Promise.withResolvers(), late=Promise.withResolvers()
    const room=await setup(t,{limit:1,concurrency:1,request:(_,options)=>{started.resolve(options.signal);return late.promise}})
    const turn=tutorRequest()
    const pending=room.post(turn)
    const signal=await started.promise
    assert.equal((await room.post(turn)).status,409)
    assert.equal((await room.post()).status,429)
    if(action==='version'){
      room.consentDB.exec("UPDATE consent SET version = 'luvani-ai-2026-12-v2'")
      late.resolve(tutorResponse())
    }else{
      const response=action==='withdraw'?await room.withdraw():await room.grant({receipt:randomUUID()})
      assert.equal(response.status,204)
      assert.ok(signal.aborted)
    }
    const result=await pending
    assert.equal(result.status,403)
    assert.deepEqual(result.body,{error:'consent_required'})
    late.resolve(tutorResponse())
    assert.equal(room.calls.length,1)
  }
})

test('error or disconnection after dispatch keeps the tutor UUID spent, without automatic resubmission', {timeout:5000},async t=>{
  const started=Promise.withResolvers()
  const ctx=await setup(t,{request:(_,options)=>{
    if(ctx.calls.length===1)return new Response('private upstream detail',{status:500})
    started.resolve(options.signal)
    return new Promise(()=>{})
  }})
  const first=tutorRequest()
  const failed=await ctx.post(first)
  assert.equal(failed.status,502)
  assert.deepEqual(failed.body,{error:'unavailable'})
  assert.equal((await ctx.post(first)).status,409)
  const second=tutorRequest()
  const socket=http({host:ctx.host,port:ctx.port,path:tutorPath,method:'POST',agent:false,
    headers:{...credentials,...second.headers}})
  socket.on('error',()=>{})
  socket.end(second.body)
  const signal=await started.promise
  const stopped=once(signal,'abort')
  socket.destroy()
  await stopped
  assert.equal((await ctx.post(second)).status,409)
  assert.equal(ctx.calls.length,2)
})
