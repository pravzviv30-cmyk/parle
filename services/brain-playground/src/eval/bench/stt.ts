/**
 * The recognisers the bench compares. Each takes a 16 kHz mono WAV and
 * returns a transcript, or null when its key is missing. Flux, nova3-fr-stream
 * and scribe-stream are streamed with the same audio and pacing (sendPaced);
 * the rest are batch calls.
 */

import type { RecognizedWord } from '@luvani/tutor-agent/src/recognitionConfidence.ts';
import { recognitionPlan } from '@luvani/tutor-agent/src/recognitionPlan.ts';

export type SttProvider = 'flux' | 'nova3-fr' | 'nova3-fr-stream' | 'nova3-multi' | 'gpt4o' | 'scribe' | 'scribe-stream';
export const STT_PROVIDERS: readonly SttProvider[] = ['flux', 'nova3-fr', 'nova3-fr-stream', 'nova3-multi', 'gpt4o', 'scribe', 'scribe-stream'];

/** List prices per audio minute (USD), for the cost line only. */
export const STT_USD_PER_MIN: Record<SttProvider, number> = {
  flux: 0.0077,
  'nova3-fr': 0.0043,
  'nova3-fr-stream': 0.0077,
  'nova3-multi': 0.0052,
  gpt4o: 0.006,
  scribe: 0.0067,
  'scribe-stream': 0.0067,
};

export interface SttResult {
  text: string;
  /** Mean word confidence, when the vendor reports one. */
  confidence: number | null;
  ms: number;
  /** Flux's words with their confidence (F1349), when it sent any. */
  words?: RecognizedWord[];
}

type Env = Record<string, string | undefined>;
const SCRIBE_MODEL = 'scribe_v2';
const SCRIBE_REALTIME_MODEL = 'scribe_v2_realtime';
const SAMPLE_RATE = 16_000;

export function sttKey(provider: SttProvider, env: Env): string | undefined {
  const key = provider === 'gpt4o' ? env.OPENAI_API_KEY
    : provider === 'scribe' || provider === 'scribe-stream' ? (env.ELEVEN_API_KEY ?? env.ELEVENLABS_API_KEY)
    : env.DEEPGRAM_API_KEY;
  return key?.trim() ? key.trim() : undefined;
}

/** The PCM payload of a WAV file (the bytes after its `data` chunk header). */
export function wavPcm(wav: Buffer): Buffer {
  let offset = 12;
  while (offset + 8 <= wav.length) {
    const id = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (id === 'data') return wav.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size + (size % 2);
  }
  throw new Error('no data chunk in WAV');
}

/** A Flux stream's result; a close with no end of turn is an error, not an empty line. */
export function fluxResult(turns: readonly string[], words: readonly { word?: string; confidence?: number }[]): Omit<SttResult, 'ms'> {
  if (turns.length === 0) throw new Error('flux: closed with no end of turn');
  const saved = words.flatMap((w) => (w.word && typeof w.confidence === 'number' ? [{ text: w.word, confidence: w.confidence }] : []));
  return { text: turns.join(' ').trim(), confidence: meanConfidence([...words]), ...(saved.length > 0 ? { words: saved } : {}) };
}

/** A streamed recogniser's finals in order; a close with no final at all is an error, not an empty line. */
export function streamResult(label: string, finals: readonly string[], words: readonly { confidence?: number }[]): Omit<SttResult, 'ms'> {
  if (finals.length === 0) throw new Error(`${label}: closed with no final transcript`);
  return { text: finals.filter((t) => t.trim()).join(' ').trim(), confidence: meanConfidence([...words]) };
}

/** The line, then 4 s of silence so a streamed turn can close: the same input for every streamed recogniser. */
function streamedPcm(wav: Buffer, sampleRate: number): Buffer {
  return Buffer.concat([wavPcm(wav), Buffer.alloc(sampleRate * 2 * 4)]);
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** 80 ms frames at twice real time: the pacing every streamed recogniser gets. */
export async function sendPaced(pcm: Buffer, sampleRate: number, send: (frame: Buffer) => void, wait: (ms: number) => Promise<void> = sleep): Promise<void> {
  const frame = sampleRate * 2 * 0.08;
  for (let i = 0; i < pcm.length; i += frame) {
    send(pcm.subarray(i, i + frame));
    await wait(40);
  }
}

function meanConfidence(words: { confidence?: number }[] | undefined): number | null {
  if (!words || words.length === 0) return null;
  return words.reduce((sum, w) => sum + (w.confidence ?? 0), 0) / words.length;
}

/** A failed call records only the provider and HTTP status: a vendor body may echo a masked key. */
export async function ok(res: Response, label: string): Promise<any> {
  if (!res.ok) throw new Error(`${label} ${res.status}`);
  return res.json();
}

/**
 * Flux over Deepgram's v2 listen websocket with production's options
 * (recognitionPlan, conversation kind, no keyterms). Audio is streamed in
 * 80 ms frames at twice real time, followed by silence so the turn closes.
 */
async function flux(wav: Buffer, key: string): Promise<Omit<SttResult, 'ms'>> {
  const plan = recognitionPlan('convo', 'multi', {});
  if (!plan.flux) throw new Error('production plan is not Flux');
  const o = plan.options;
  const params = new URLSearchParams({
    model: o.model,
    sample_rate: String(o.sampleRate),
    encoding: 'linear16',
    mip_opt_out: 'true',
    eot_timeout_ms: String(o.eotTimeoutMs),
  });
  for (const hint of o.languageHint) params.append('language_hint', hint);
  if (o.numerals) params.set('numerals', 'true');
  const pcm = streamedPcm(wav, o.sampleRate);
  const ws = new WebSocket(`wss://api.deepgram.com/v2/listen?${params}`, ['token', key]);
  ws.binaryType = 'arraybuffer';
  const turns: string[] = [];
  const words: { word?: string; confidence?: number }[] = [];
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.close(); reject(new Error('flux timed out')); }, 60_000);
    const finish = () => {
      clearTimeout(timer);
      try { resolve(fluxResult(turns, words)); } catch (error) { reject(error); }
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error('flux websocket error')); };
    ws.onclose = finish;
    ws.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      const msg = JSON.parse(event.data);
      if (msg.type === 'Error') { clearTimeout(timer); reject(new Error('flux: vendor error')); ws.close(); }
      if (msg.type === 'TurnInfo' && msg.event === 'EndOfTurn') {
        turns.push(msg.transcript ?? '');
        words.push(...(msg.words ?? []));
      }
    };
    ws.onopen = async () => {
      await sendPaced(pcm, o.sampleRate, (frame) => ws.send(frame));
      ws.send(JSON.stringify({ type: 'CloseStream' }));
    };
  });
}

/**
 * Nova-3 fr over Deepgram's v1 listen websocket, as production's Nova path builds
 * it (recognitionPlan with LUVANI_STT_NOVA_KINDS, then deepgram.STT's defaults),
 * fed exactly like Flux.
 */
export async function nova3Stream(wav: Buffer, key: string, Ws: typeof WebSocket = WebSocket): Promise<Omit<SttResult, 'ms'>> {
  const plan = recognitionPlan('convo', 'fr', { LUVANI_STT_NOVA_KINDS: 'convo' });
  if (plan.flux) throw new Error('production plan is not Nova-3');
  const params = new URLSearchParams({
    model: plan.options.model,
    language: plan.options.language,
    encoding: 'linear16',
    sample_rate: String(SAMPLE_RATE),
    channels: '1',
    // @livekit/agents-plugin-deepgram 1.9 defaults.
    interim_results: 'true',
    punctuate: 'true',
    smart_format: 'true',
    no_delay: 'true',
    endpointing: '25',
    filler_words: 'false',
    mip_opt_out: 'true',
  });
  const ws = new Ws(`wss://api.deepgram.com/v1/listen?${params}`, ['token', key]);
  ws.binaryType = 'arraybuffer';
  let ended = false;
  const finals: string[] = [];
  const words: { confidence?: number }[] = [];
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.close(); reject(new Error('nova-3 stream timed out')); }, 60_000);
    const finish = () => {
      clearTimeout(timer);
      if (!ended) { reject(new Error('nova-3 stream: closed before the end of the line')); return; }
      try { resolve(streamResult('nova-3 stream', finals, words)); } catch (error) { reject(error); }
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error('nova-3 stream websocket error')); };
    ws.onclose = finish;
    ws.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      const msg = JSON.parse(event.data);
      if (msg.type === 'Error') { clearTimeout(timer); reject(new Error('nova-3 stream: vendor error')); ws.close(); }
      if (msg.type === 'Results' && msg.is_final) {
        const alt = msg.channel?.alternatives?.[0];
        finals.push(alt?.transcript ?? '');
        words.push(...(alt?.words ?? []));
      }
    };
    ws.onopen = async () => {
      await sendPaced(streamedPcm(wav, SAMPLE_RATE), SAMPLE_RATE, (frame) => ws.send(frame));
      ended = true;
      ws.send(JSON.stringify({ type: 'CloseStream' }));
    };
  });
}

/** Scribe realtime as @livekit/agents-plugin-elevenlabs 1.9 opens it with no server VAD: manual commit. */
export function scribeStreamUrl(): string {
  const params = new URLSearchParams({
    model_id: SCRIBE_REALTIME_MODEL,
    audio_format: `pcm_${SAMPLE_RATE}`,
    commit_strategy: 'manual',
    language_code: 'fr',
  });
  return `wss://api.elevenlabs.io/v1/speech-to-text/realtime?${params}`;
}

/** Scribe realtime, fed exactly like Flux, then one commit (the plugin's flush). The key goes in a header. */
export async function scribeStream(wav: Buffer, key: string, Ws: typeof WebSocket = WebSocket): Promise<Omit<SttResult, 'ms'>> {
  // Node's WebSocket (undici) takes headers; the DOM type in scope does not know that option.
  const ws = new Ws(scribeStreamUrl(), { headers: { 'xi-api-key': key } } as unknown as string[]);
  const chunk = (audio: Buffer, commit: boolean) =>
    JSON.stringify({ message_type: 'input_audio_chunk', audio_base_64: audio.toString('base64'), commit, sample_rate: SAMPLE_RATE });
  const commits: string[] = [];
  let committed = false;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { ws.close(); reject(new Error('scribe stream timed out')); }, 60_000);
    const finish = () => {
      clearTimeout(timer);
      if (!committed) { reject(new Error('scribe stream: closed before the end of the line')); return; }
      try { resolve(streamResult('scribe stream', commits, [])); } catch (error) { reject(error); }
    };
    ws.onerror = () => { clearTimeout(timer); reject(new Error('scribe stream websocket error')); };
    ws.onclose = finish;
    ws.onmessage = (event) => {
      if (typeof event.data !== 'string') return;
      const msg = JSON.parse(event.data);
      if (/error|exceeded/.test(msg.message_type ?? '')) { clearTimeout(timer); reject(new Error('scribe stream: vendor error')); ws.close(); }
      if (msg.message_type === 'committed_transcript') {
        commits.push(msg.text ?? '');
        // Settle now: ElevenLabs may then drop the socket without a clean close.
        if (committed) { finish(); ws.close(); }
      }
    };
    ws.onopen = async () => {
      await sendPaced(streamedPcm(wav, SAMPLE_RATE), SAMPLE_RATE, (frame) => ws.send(chunk(frame, false)));
      committed = true;
      ws.send(chunk(Buffer.alloc(0), true));
    };
  });
}

async function nova3(wav: Buffer, key: string, language: 'fr' | 'multi'): Promise<Omit<SttResult, 'ms'>> {
  const res = await fetch(`https://api.deepgram.com/v1/listen?model=nova-3&language=${language}&mip_opt_out=true`, {
    method: 'POST',
    headers: { Authorization: `Token ${key}`, 'Content-Type': 'audio/wav' },
    body: new Uint8Array(wav),
  });
  const alt = (await ok(res, 'nova-3')).results?.channels?.[0]?.alternatives?.[0];
  return { text: alt?.transcript ?? '', confidence: meanConfidence(alt?.words) };
}

async function gpt4o(wav: Buffer, key: string): Promise<Omit<SttResult, 'ms'>> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'line.wav');
  form.append('model', 'gpt-4o-transcribe');
  form.append('language', 'fr');
  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  return { text: (await ok(res, 'gpt-4o-transcribe')).text ?? '', confidence: null };
}

async function scribe(wav: Buffer, key: string): Promise<Omit<SttResult, 'ms'>> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'line.wav');
  form.append('model_id', SCRIBE_MODEL);
  form.append('language_code', 'fr');
  form.append('tag_audio_events', 'false');
  const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST',
    headers: { 'xi-api-key': key },
    body: form,
  });
  return { text: (await ok(res, `scribe ${SCRIBE_MODEL}`)).text ?? '', confidence: null };
}

export async function transcribe(provider: SttProvider, wav: Buffer, key: string): Promise<SttResult> {
  const started = Date.now();
  const result = provider === 'flux' ? await flux(wav, key)
    : provider === 'nova3-fr' ? await nova3(wav, key, 'fr')
    : provider === 'nova3-fr-stream' ? await nova3Stream(wav, key)
    : provider === 'nova3-multi' ? await nova3(wav, key, 'multi')
    : provider === 'gpt4o' ? await gpt4o(wav, key)
    : provider === 'scribe' ? await scribe(wav, key)
    : await scribeStream(wav, key);
  return { ...result, ms: Date.now() - started };
}
