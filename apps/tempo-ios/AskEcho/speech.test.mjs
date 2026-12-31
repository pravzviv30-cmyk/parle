// All model and speech requests go to in-process fakes. Only loopback HTTP
// and an in-memory consent ledger are used, even on a configured developer Mac.
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import { request as http } from 'node:http'
import { syncBuiltinESMExports } from 'node:module'
import { DatabaseSync } from 'node:sqlite'
import { consentVersion, startRelay } from './relay.mjs'
import { configuredVoice, tutorSpeech } from './speech.mjs'

const roles = ['emilie','alexandre','guillaume','marie','anatole','sarah']
const voices = Object.fromEntries(roles.map((name,i) => [name,String(i+1).repeat(20)]))
const key = 'test-model-only'
const token = 'test_'+randomUUID()
const speechKey = 'test-speech-only'
const receipt = randomUUID()
const role = 'tts-v1/alexandre'
const turnHeader = 'X-Luvani-Turn', receiptHeader = 'X-Luvani-Receipt', voiceHeader = 'X-Luvani-Voice'
const input = {scene:0,level:0,text:'Un petit expresso, merci.',mode:'typed',assisted:false,history:[]}
const reply = {reply:'Sur place ou à emporter ?',meaning:'For here or to go?',
  feedback:'Expresso works for a short coffee.',focus:'vocabulary',correction:'',translation:'',
  verdict:'matched',evidence:'Un petit expresso'}
const completion = (answer=reply) => Response.json({status:'completed',output:[
  {type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(answer)}]}]})
const frame = Buffer.concat([Buffer.from([0xff,0xfb,0x90,0x64]),Buffer.alloc(413)])
const bytes = Buffer.concat([Buffer.from('ID3'),Buffer.from([4,0,0,0,0,0,0]),frame])
const audio = (data=bytes,headers={}) => new Response(data,{headers:{'Content-Type':'audio/mpeg',...headers}})
const config = overrides => ({key:speechKey,voices,until:Date.now()+60_000,characters:1_000,
  request:async()=>audio(),...overrides})
const unavailable = {status:503,message:'voice_unavailable'}
const signal = new AbortController().signal

async function setup(t, {consent=true,model=()=>completion(),provider=()=>audio(),speech={},...options}={}) {
  const modelCalls=[], audioCalls=[]
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const server=await startRelay({token,key,port:0,limit:60,consentDB:db,...options,
    request:(...args)=>{modelCalls.push(args);return model(...args)},
    voice:speech===false ? undefined : config({...speech,
      request:(...args)=>{audioCalls.push(args);return provider(...args)}})})
  t.after(()=>{server.close();server.closeAllConnections()})
  const {address:host,port}=server.address()
  assert.equal(host,'127.0.0.1')
  function call(path,body,headers={},method='POST',{signal,chunked=false}={}) {
    const all={Authorization:'Bearer '+token,'Content-Type':'application/json',[receiptHeader]:receipt,...headers}
    for(const [key,value] of Object.entries(all)) if(value===undefined) delete all[key]
    return new Promise((resolve,reject)=>{
      const req=http({host,port,path,method,headers:all,signal,agent:false},res=>{
        const parts=[]
        res.on('error',reject)
        res.on('data',data=>parts.push(data))
        res.on('end',()=>{
          const raw=Buffer.concat(parts)
          const parsed=raw.length && res.headers['content-type']?.startsWith('application/json')
          try {resolve({status:res.statusCode,headers:res.headers,body:parsed?JSON.parse(raw):raw})}
          catch(error){reject(error)}
        })
      })
      req.on('error',reject)
      req.setTimeout(3000,()=>req.destroy(Error('Loopback stalled')))
      if(chunked) req.write(body)
      req.end(chunked ? undefined : body)
    })
  }
  const grant=(id=receipt)=>call('/v1/consent',JSON.stringify({
    receipt:id,version:consentVersion,ageConfirmed:true,aiConsent:true}))
  const withdraw=(id=receipt)=>call('/v1/consent','',{[receiptHeader]:id},'DELETE')
  const turn=(id,headers={},item=input)=>call('/v1/tutor',JSON.stringify(item),
    {[turnHeader]:id,[voiceHeader]:role,...headers})
  const speak=(id,headers={},body='{}',extra)=>call('/v1/tutor/speech',body,
    {[turnHeader]:id,[voiceHeader]:role,...headers},'POST',extra)
  if(consent) assert.equal((await grant()).status,204)
  return {modelCalls,audioCalls,call,grant,withdraw,turn,speak}
}

function error(result,status,code) {
  assert.equal(result.status,status)
  assert.deepEqual(result.body,{error:code})
  assert.equal(result.headers['cache-control'],'no-store')
}

test('voice is opt-in, time and character limited, and cannot share pairing or model credentials',async t=>{
  assert.equal(configuredVoice({}),undefined)
  const now=()=>1000
  for(const invalid of [{key:''},{key:'space key'},{voices:{}},{voices:{...voices,sarah:'../other'}},
    {characters:0},{characters:100001},{characters:1.5},{characters:NaN},{characters:'10'},
    {until:1000},{until:3601001},{until:'60000'},{until:Infinity},{until:NaN}])
    assert.throws(()=>tutorSpeech(config({now,until:3601000,...invalid})),/Invalid voice configuration/)
  for(const secret of [key,token])
    await assert.rejects(setup(t,{speech:{key:secret}}),/distinct voice credentials/)
  const {turn,speak,audioCalls}=await setup(t,{speech:false})
  const id=randomUUID()
  assert.equal((await turn(id)).status,200)
  error(await speak(id),503,'voice_unavailable')
  assert.equal(audioCalls.length,0)
})

test('the private manifest maps only six approved voice IDs and requires a separate budget and deadline',t=>{
  const env={LUVANI_SPEECH_MANIFEST:'memory://manifest',ELEVEN_API_KEY:speechKey,
    LUVANI_SPEECH_CHARS:'100',LUVANI_SPEECH_UNTIL:'60'}
  const clips=Object.fromEntries(roles.map(r=>[r,{voiceKey:'elevenlabs:'+voices[r]+':test'}]))
  clips.other={voiceKey:'elevenlabs:'+voices.emilie+':unused'}
  const read=t.mock.method(fs,'readFileSync',(file,encoding)=>{
    assert.equal(file,env.LUVANI_SPEECH_MANIFEST)
    assert.equal(encoding,'utf8')
    return JSON.stringify({clips})
  })
  try {
    syncBuiltinESMExports()
    assert.deepEqual(configuredVoice(env),{key:speechKey,voices,characters:100,until:60_000})
    const load=patch=>tutorSpeech(config({...configuredVoice({...env,...patch}),now:()=>1_000}))
    assert.doesNotThrow(()=>load({LUVANI_SPEECH_CHARS:100,LUVANI_SPEECH_UNTIL:60}))
    for(const field of ['LUVANI_SPEECH_CHARS','LUVANI_SPEECH_UNTIL'])
      for(const value of [undefined,'','0','-1','10abc','NaN','Infinity','1e2','0x10','10.5',' 100','100 ','+10'])
        assert.throws(()=>load({[field]:value}),field+' = '+value)
    assert.throws(()=>load({ELEVEN_API_KEY:undefined,OPENAI_API_KEY:key}))
    clips.sarah.voiceKey='wrong-provider:'+voices.sarah+':test'
    assert.throws(()=>load({}))
  } finally {
    read.mock.restore()
    syncBuiltinESMExports()
  }
})

test('the last model turn returns original text first, then one separately requested French clip',async t=>{
  const {turn,speak,modelCalls,audioCalls}=await setup(t,{limit:1,perMinute:1})
  const id=randomUUID()
  const caption=await turn(id)
  assert.equal(caption.status,200)
  assert.deepEqual(caption.body,{...reply,eligible:true})
  assert.equal(audioCalls.length,0)
  assert.equal(modelCalls.length,1)
  for(const secret of [role,speechKey,token,receipt,id]) assert.ok(!JSON.stringify(modelCalls).includes(secret))
  error(await turn(randomUUID()),429,'limit_reached')
  const sound=await speak(id)
  assert.equal(sound.status,200)
  assert.deepEqual(sound.body,bytes)
  assert.equal(sound.headers['content-type'],'audio/mpeg')
  assert.equal(sound.headers['content-length'],String(bytes.length))
  assert.equal(sound.headers['cache-control'],'no-store')
  assert.equal(sound.headers['x-content-type-options'],'nosniff')
  assert.equal(sound.headers['access-control-allow-origin'],undefined)
  assert.equal(audioCalls.length,1)
  const [[url,options]]=audioCalls
  assert.equal(url,'https://api.elevenlabs.io/v1/text-to-speech/'+voices.alexandre+'/stream?output_format=mp3_44100_128')
  assert.equal(options.method,'POST')
  assert.equal(options.redirect,'error')
  assert.equal(options.headers['xi-api-key'],speechKey)
  const {voice_settings,...request}=JSON.parse(options.body)
  assert.deepEqual(request,{text:reply.reply,model_id:'eleven_flash_v2_5',language_code:'fr'})
  assert.equal(typeof voice_settings,'object')
  for(const secret of [key,token,receipt,id,input.text,reply.meaning,reply.feedback,reply.evidence])
    assert.ok(!JSON.stringify(audioCalls).includes(secret))
  error(await speak(id),503,'voice_unavailable')
  assert.equal(audioCalls.length,1)
  assert.equal(modelCalls.length,1)
})

test('all six explicit tutors route to their own voice and a direct language answer stays short',async t=>{
  const phrase='Une souris.'
  const {turn,speak,audioCalls}=await setup(t,{model:()=>completion({...reply,reply:phrase,meaning:'A mouse.',
    verdict:'uncertain',evidence:'',feedback:'Use une with souris.'})})
  for(const name of roles) {
    const id=randomUUID(), headers={[voiceHeader]:'tts-v1/'+name}
    const result=await turn(id,headers,{...input,text:'What is a computer mouse in French?'})
    assert.equal(result.body.reply,phrase)
    assert.equal(result.body.eligible,false)
    assert.equal((await speak(id,headers)).status,200)
    const [url,opts]=audioCalls.at(-1)
    assert.equal(new URL(url).pathname,'/v1/text-to-speech/'+voices[name]+'/stream')
    assert.equal(JSON.parse(opts.body).text,phrase)
  }
  assert.equal(audioCalls.length,6)
})

test('a direct caller, duplicate headers, unknown voice or invalid model reply cannot schedule speech',async t=>{
  const {grant,turn,speak,modelCalls,audioCalls}=await setup(t,{consent:false})
  const id=randomUUID()
  error(await speak(id),403,'consent_required')
  error(await turn(id),403,'consent_required')
  assert.equal((await grant()).status,204)
  error(await speak(id),503,'voice_unavailable')
  const invalid=[undefined,'tts-v1/other','tts-v1/../alexandre','tts-v2/alexandre',[role,role],
    'TTS-v1/alexandre','tts-v1/Alexandre','tts-v1/ alexandre','tts-v1/%61lexandre',role+'?text=test']
  for(const value of invalid) {
    const turnID=randomUUID()
    assert.equal((await turn(turnID,{[voiceHeader]:value})).status,200)
    error(await speak(turnID),503,'voice_unavailable')
  }
  assert.equal(modelCalls.length,invalid.length)
  assert.equal(audioCalls.length,0)
  const bad=await setup(t,{model:()=>completion({...reply,reply:'https://invalid.test?'})})
  error(await bad.turn(id),502,'unusable_answer')
  error(await bad.speak(id),503,'voice_unavailable')
  assert.equal(bad.audioCalls.length,0)
})

test('a photo chat answer sharing the same relay cannot authorize speech',async t=>{
  const {call,speak,audioCalls}=await setup(t,{model:()=>completion({
    kind:'answer',subject:'computer mouse',french:'Une souris',english:'A computer mouse',
    note:'',nextQuestion:'Can you use it in an example?'})})
  const id=randomUUID()
  const result=await call('/v1/echo',JSON.stringify({
    question:'What is this?',subject:'',confirmed:false,history:[]
  }),{[turnHeader]:id,[voiceHeader]:role})
  assert.equal(result.status,200)
  error(await speak(id),503,'voice_unavailable')
  assert.equal(audioCalls.length,0)
})

test('authorization, header uniqueness, exact JSON and two-byte upload limit precede speech',async t=>{
  const {turn,speak,call,audioCalls}=await setup(t)
  const id=randomUUID(), auth='Bearer '+token
  assert.equal((await turn(id)).status,200)
  error(await turn(id),409,'duplicate_turn')
  for(const headers of [{Authorization:undefined},{Authorization:'Bearer invalid'},{Authorization:[auth,auth]}])
    error(await speak(id,headers),401,'unauthorized')
  for(const value of [undefined,randomUUID(),[receipt,receipt]])
    error(await speak(id,{[receiptHeader]:value}),403,'consent_required')
  for(const value of [undefined,randomUUID(),'invalid',[id,id]])
    error(await speak(id,{[turnHeader]:value}),503,'voice_unavailable')
  for(const value of [undefined,'tts-v1/marie',role+', '+role,[role,role]])
    error(await speak(id,{[voiceHeader]:value}),503,'voice_unavailable')
  error(await speak(id,{Origin:'https://invalid.test'}),403,'origin_disallowed')
  error(await call('/v1/tutor/speech?query','{}'),404,'not_found')
  error(await call('/v1/tutor/speech','',{},'GET'),405,'method_not_allowed')
  for(const headers of [{'Content-Encoding':'gzip'},{'Content-Type':'text/plain'},
    {'Content-Type':['application/json','application/json']}])
    error(await speak(id,headers),415,'json_required')
  for(const body of ['','[', '[]','42',Buffer.from([0xff,0x00])])
    error(await speak(id,{},body),400,'invalid_request')
  for(const chunked of [false,true])
    error(await speak(id,{},'{"text":"say my text"}',{chunked}),413,'too_large')
  assert.equal(audioCalls.length,0)
  assert.equal((await speak(id)).status,200)
  assert.equal(audioCalls.length,1)
})

test('only a matching grant, turn, voice and unexpired request can spend a queued line',async()=>{
  let clock=1_000, calls=0
  const tts=tutorSpeech(config({now:()=>clock,until:200_000,request:()=>{calls++;return audio(frame)}}))
  const id=randomUUID()
  const get=(grant=receipt,outer=signal)=>tts.speak(id,grant,role,outer)
  for(const invalid of ['',undefined,'é'.repeat(241)]) {
    tts.prepare(id,receipt,role,invalid)
    await assert.rejects(get(),unavailable)
  }
  tts.prepare(id,receipt,role,reply.reply)
  await assert.rejects(get(randomUUID()),unavailable)
  await assert.rejects(get(receipt,AbortSignal.abort()),unavailable)
  tts.forget(randomUUID())
  clock+=89_999
  assert.deepEqual(await get(),frame)
  tts.prepare(id,receipt,role,reply.reply)
  clock+=90_000
  await assert.rejects(get(),unavailable)
  tts.prepare(id,receipt,role,reply.reply)
  clock=200_000
  await assert.rejects(get(),unavailable)
  tts.prepare(id,receipt,role,reply.reply)
  await assert.rejects(get(),unavailable)
  assert.equal(calls,1)
  tts.forget()
})

test('an expired session never returns stale audio even if the provider resolves before the timer fires',async()=>{
  let now=1_000
  const tts=tutorSpeech(config({until:60_000,now:()=>now,request:()=>{
    now=60_000
    return audio()
  }}))
  const id=randomUUID()
  tts.prepare(id,receipt,role,reply.reply)
  await assert.rejects(tts.speak(id,receipt,role,signal),unavailable)
})

test('the exact character budget is spent once even on concurrent replay, and never blocks text',async t=>{
  const {turn,speak,audioCalls}=await setup(t,{speech:{characters:reply.reply.length}})
  const id=randomUUID(), next=randomUUID()
  assert.equal((await turn(id)).status,200)
  const attempts=await Promise.all([speak(id),speak(id)])
  assert.deepEqual(attempts.map(x=>x.status).sort(),[200,503])
  assert.equal((await turn(next)).status,200)
  error(await speak(next),429,'voice_limit')
  error(await speak(next),503,'voice_unavailable')
  assert.equal((await turn(randomUUID(),{[voiceHeader]:undefined})).status,200)
  assert.equal(audioCalls.length,1)
})

test('a provider error, incomplete audio or excessive download never reaches the phone',async()=>{
  const max=384*1024
  const secret=key+speechKey+token+receipt
  const chunked=()=>audio(new ReadableStream({start(controller) {
    controller.enqueue(bytes)
    controller.enqueue(Buffer.alloc(max))
    controller.close()
  }}))
  const cases=[
    ()=>{throw Error(secret)},()=>new Response(secret,{status:429}),
    ()=>new Response(secret,{status:503}),()=>new Response(null,{status:204}),
    ()=>audio(bytes,{'Content-Type':'text/html'}),()=>audio(bytes,{'Content-Type':'audio/mpegx'}),
    ()=>audio(bytes,{'Content-Length':max+1}),chunked,
    ()=>audio(bytes.subarray(0,200)),()=>audio(Buffer.alloc(300)),()=>audio(null),
    ()=>audio(Buffer.concat([Buffer.from([0xcd,0xc4,0xb3]),frame])),
    ...[0xe0,0xf0,0xfd,0xff].map(b=>()=>audio(Buffer.concat([Buffer.from([0xff,b]),frame]))),
    ()=>audio(new ReadableStream({start(controller) {controller.error(Error(secret))}}))
  ]
  for(const provider of cases) {
    let calls=0
    const tts=tutorSpeech(config({characters:reply.reply.length,request:()=>{calls++;return provider()}}))
    const id=randomUUID(), next=randomUUID()
    tts.prepare(id,receipt,role,reply.reply)
    await assert.rejects(tts.speak(id,receipt,role,signal),unavailable)
    await assert.rejects(tts.speak(id,receipt,role,signal),unavailable)
    tts.prepare(next,receipt,role,reply.reply)
    await assert.rejects(tts.speak(next,receipt,role,signal),{status:429,message:'voice_limit'})
    assert.equal(calls,1)
  }
})

test('voice failures keep provider secrets private and never retry the language model',async t=>{
  const {turn,speak,modelCalls,audioCalls}=await setup(t,{provider(){
    throw Error([receipt,speechKey,token,key,reply.reply,input.text].join(' '))
  }})
  const id=randomUUID()
  assert.equal((await turn(id)).status,200)
  error(await speak(id),503,'voice_unavailable')
  error(await speak(id),503,'voice_unavailable')
  assert.equal(modelCalls.length,1)
  assert.equal(audioCalls.length,1)
})

test('a stalled speech provider releases its slot at timeout and cannot replay',async t=>{
  const {turn,speak,audioCalls}=await setup(t,{concurrency:1,speech:{timeout:25},
    provider:()=>new Promise(()=>{})})
  const id=randomUUID()
  assert.equal((await turn(id)).status,200)
  error(await speak(id),503,'voice_unavailable')
  assert.equal(audioCalls[0][1].signal.aborted,true)
  error(await speak(id),503,'voice_unavailable')
  assert.equal((await turn(randomUUID())).status,200)
  assert.equal(audioCalls.length,1)
})

test('a stream that stalls after its first audio packet cannot send a partial clip',async t=>{
  const {turn,speak,audioCalls}=await setup(t,{concurrency:1,speech:{timeout:25},
    provider:(_,options)=>audio(new ReadableStream({start(stream) {
      stream.enqueue(bytes)
      options.signal.addEventListener('abort',()=>stream.close(),{once:true})
    }}))})
  const id=randomUUID()
  assert.equal((await turn(id)).status,200)
  error(await speak(id),503,'voice_unavailable')
  assert.equal(audioCalls.length,1)
  assert.equal(audioCalls[0][1].signal.aborted,true)
  assert.equal((await turn(randomUUID())).status,200)
})

test('same consent is idempotent, but replacement and withdrawal invalidate queued lines',async t=>{
  const {turn,speak,grant,withdraw,audioCalls}=await setup(t)
  const first=randomUUID(), second=randomUUID(), final=randomUUID(), other=randomUUID()
  assert.equal((await turn(first)).status,200)
  assert.equal((await grant()).status,204)
  assert.equal((await speak(first)).status,200)
  assert.equal((await turn(second)).status,200)
  assert.equal((await grant(other)).status,204)
  error(await speak(second),403,'consent_required')
  error(await speak(second,{[receiptHeader]:other}),503,'voice_unavailable')
  error(await grant(),409,'receipt_withdrawn')
  assert.equal((await turn(final,{[receiptHeader]:other})).status,200)
  assert.equal((await withdraw(other)).status,204)
  error(await speak(final,{[receiptHeader]:other}),403,'consent_required')
  error(await grant(other),409,'receipt_withdrawn')
  assert.equal(audioCalls.length,1)
})

test('a slow old model answer can never replace the most recent speech choice',async t=>{
  for(const choice of [role,undefined]) {
    const started=Promise.withResolvers(), release=Promise.withResolvers()
    let first=true
    const {turn,speak,audioCalls}=await setup(t,{model(){
      if(!first) return completion()
      first=false
      started.resolve()
      return release.promise
    }})
    const old=randomUUID(), fresh=randomUUID()
    const pending=turn(old)
    await started.promise
    error(await speak(old),503,'voice_unavailable')
    assert.equal((await turn(fresh,{[voiceHeader]:choice})).status,200)
    release.resolve(completion({...reply,reply:'Vous voulez aussi un verre d’eau ?'}))
    assert.equal((await pending).status,200)
    error(await speak(old),503,'voice_unavailable')
    assert.equal((await speak(fresh)).status,choice?200:503)
    assert.equal(audioCalls.length,choice?1:0)
    if(choice) assert.equal(JSON.parse(audioCalls[0][1].body).text,reply.reply)
  }
})

for(const action of ['withdraw','replace','next turn','disconnect']) {
  test(action+' cancels an in-flight generation, drops late audio and keeps the cost spent',async t=>{
    const started=Promise.withResolvers(), release=Promise.withResolvers()
    const {turn,speak,withdraw,grant,audioCalls}=await setup(t,{
      concurrency:1,speech:{characters:reply.reply.length},
      provider:(_,opts)=>{started.resolve(opts.signal);return release.promise}
    })
    const id=randomUUID(), next=randomUUID(), replacement=randomUUID()
    const selected=action==='replace'||action==='withdraw'?{[receiptHeader]:replacement}:{}
    assert.equal((await turn(id)).status,200)
    const caller=new AbortController()
    const pending=speak(id,{},'{}',{signal:caller.signal})
    const providerSignal=await started.promise
    if(action==='disconnect') {
      const aborted=Promise.withResolvers()
      providerSignal.addEventListener('abort',aborted.resolve,{once:true})
      caller.abort()
      await assert.rejects(pending,{name:'AbortError'})
      await aborted.promise
    } else if(action==='next turn') {
      assert.equal((await turn(next)).status,200)
      error(await pending,409,'voice_superseded')
    } else {
      if(action==='withdraw') assert.equal((await withdraw()).status,204)
      assert.equal((await grant(replacement)).status,204)
      error(await pending,403,'consent_required')
    }
    assert.equal(providerSignal.aborted,true)
    release.resolve(audio())
    if(action!=='next turn') assert.equal((await turn(next,selected)).status,200)
    error(await speak(next,selected),429,'voice_limit')
    assert.equal(audioCalls.length,1)
  })
}
