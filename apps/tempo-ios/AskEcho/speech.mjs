// Optional, private tutor output. Only an explicitly requested, validated
// tutor reply can be spoken. Nothing from the device can set the wording.
import {readFileSync} from 'node:fs'
import {Failure} from './coach.mjs'

const roles = ['emilie', 'alexandre', 'guillaume', 'marie', 'anatole', 'sarah']
const limit = 384 * 1024
const unavailable = () => new Failure(503,'voice_unavailable')

export function configuredVoice(env) {
  if (!env.LUVANI_SPEECH_MANIFEST) return undefined
  if(![env.LUVANI_SPEECH_CHARS,env.LUVANI_SPEECH_UNTIL].every(v=>/^[1-9]\d*$/.test(v)))
    throw Error('Invalid voice limits')
  const {clips} = JSON.parse(readFileSync(env.LUVANI_SPEECH_MANIFEST,'utf8'))
  const voices = Object.fromEntries(roles.map(role=>[role,clips[role]?.voiceKey?.match(/^elevenlabs:([A-Za-z0-9]{20}):/)?.[1]]))
  return {voices, key:env.ELEVEN_API_KEY, characters:Number(env.LUVANI_SPEECH_CHARS),
          until:1000*Number(env.LUVANI_SPEECH_UNTIL)}
}

// Explicit configuration only. Never reuse the language-model credential.
// A timeout or interrupted request remains spent. The budget counts raw
// characters, not credits (custom rates and contract prices vary).
export function tutorSpeech({voices,key,characters,until,request=fetch,now=Date.now,timeout=5500}) {
  if (!key?.trim() || /\s/.test(key) || !Number.isSafeInteger(characters) || characters<1 ||
      characters>100000 || !Number.isSafeInteger(until) || until<=now() ||
      until-now()>3600_000 || !roles.every(r=>/^[a-zA-Z0-9]{20}$/.test(voices?.[r]??'')))
    throw Error('Invalid voice configuration')
  const pending=new Map()
  let remaining=characters
  function clear(id) {
    clearTimeout(pending.get(id)?.timer)
    pending.delete(id)
  }
  function forget(receipt) {
    for (const [id,item] of pending) if(!receipt || receipt===item.receipt) clear(id)
  }
  function prepare(id,receipt,choice,reply) {
    const name=roles.find(v=>choice==='tts-v1/'+v)
    if (!name || now()>=until || !reply?.length || reply.length>240) return
    // This relay has one active learner. Only the newest answer is replayable.
    forget()
    const expires=Math.min(until,now()+90000)
    const timer=setTimeout(()=>clear(id),Math.max(0,expires-now())).unref()
    pending.set(id,{receipt,name,reply,expires,timer})
  }
  async function speak(id,receipt,choice,outer) {
    const item=pending.get(id)
    if(!item || item.receipt!==receipt || choice!=='tts-v1/'+item.name ||
        now()>=item.expires || outer.aborted) throw unavailable()
    clear(id)
    if (item.reply.length>remaining) throw new Failure(429,'voice_limit')
    remaining-=item.reply.length
    const signal=AbortSignal.any([outer,AbortSignal.timeout(Math.max(1,Math.min(timeout,until-now())))])
    const path='https://api.elevenlabs.io/v1/text-to-speech/'+voices[item.name]+'/stream?output_format=mp3_44100_128'
    let stop
    const interrupted=new Promise((_,reject)=>{stop=()=>reject(unavailable())})
    signal.addEventListener('abort',stop,{once:true})
    async function receive() {
      const result=await request(path,{method:'POST',signal,redirect:'error',
        headers:{'xi-api-key':key,Accept:'audio/mpeg','Content-Type':'application/json'},
        body:JSON.stringify({text:item.reply,model_id:'eleven_flash_v2_5',language_code:'fr',
          voice_settings:{stability:0.5,similarity_boost:0.75,style:0,use_speaker_boost:true}})})
      if(result.status!==200 || !/^audio\/mpeg(?:\s*;|$)/i.test(result.headers.get('content-type')??'') ||
          Number(result.headers.get('content-length'))>limit) {
        await result.body?.cancel()
        throw unavailable()
      }
      const parts=[]
      let size=0
      for await(const chunk of result.body) {
        signal.throwIfAborted()
        size+=chunk.length
        if(size>limit) throw unavailable()
        parts.push(chunk)
      }
      const bytes=Buffer.concat(parts,size)
      if(size<256 || !(bytes.subarray(0,3).equals(Buffer.from('ID3')) || (bytes[0]===255 && (bytes[1]&0xfe)===0xfa))) throw unavailable()
      return bytes
    }
    try {
      const audio=await Promise.race([receive(),interrupted])
      signal.throwIfAborted()
      if(now()>=until) throw unavailable()
      return audio
    } catch { throw unavailable() }
    finally { signal.removeEventListener('abort',stop) }
  }
  return {prepare,speak,forget}
}
