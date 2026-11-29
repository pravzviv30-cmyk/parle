/**
 * The five recognisers the bench compares. Each takes a 16 kHz mono WAV and
 * returns a transcript, or null when its key is missing.
 */

import { recognitionPlan } from '@luvani/tutor-agent/src/recognitionPlan.ts';

export type SttProvider = 'flux' | 'nova3-fr' | 'nova3-multi' | 'gpt4o' | 'scribe';
export const STT_PROVIDERS: readonly SttProvider[] = ['flux', 'nova3-fr', 'nova3-multi', 'gpt4o', 'scribe'];

/** List prices per audio minute (USD), for the cost line only. */
export const STT_USD_PER_MIN: Record<SttProvider, number> = {
  flux: 0.0077,
  'nova3-fr': 0.0043,
  'nova3-multi': 0.0052,
  gpt4o: 0.006,
  scribe: 0.0067,
};

export interface SttResult {
  text: string;
  /** Mean word confidence, when the vendor reports one. */
  confidence: number | null;
  ms: number;
}

type Env = Record<string, string | undefined>;
const SCRIBE_MODEL = 'scribe_v2';

export function sttKey(provider: SttProvider, env: Env): string | undefined {
  const key = provider === 'gpt4o' ? env.OPENAI_API_KEY
    : provider === 'scribe' ? (env.ELEVEN_API_KEY ?? env.ELEVENLABS_API_KEY)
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
export function fluxResult(turns: readonly string[], words: readonly { confidence?: number }[]): Omit<SttResult, 'ms'> {
  if (turns.length === 0) throw new Error('flux: closed with no end of turn');
  return { text: turns.join(' ').trim(), confidence: meanConfidence([...words]) };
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
  const pcm = Buffer.concat([wavPcm(wav), Buffer.alloc(o.sampleRate * 2 * 4)]);
  const ws = new WebSocket(`wss://api.deepgram.com/v2/listen?${params}`, ['token', key]);
  ws.binaryType = 'arraybuffer';
  const turns: string[] = [];
  const words: { confidence?: number }[] = [];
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
      const frame = o.sampleRate * 2 * 0.08;
      for (let i = 0; i < pcm.length; i += frame) {
        ws.send(pcm.subarray(i, i + frame));
        await new Promise((r) => setTimeout(r, 40));
      }
      ws.send(JSON.stringify({ type: 'CloseStream' }));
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
    : provider === 'nova3-multi' ? await nova3(wav, key, 'multi')
    : provider === 'gpt4o' ? await gpt4o(wav, key)
    : await scribe(wav, key);
  return { ...result, ms: Date.now() - started };
}
