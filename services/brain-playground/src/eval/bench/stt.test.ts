import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fluxResult, nova3Stream, ok, scribeStream, scribeStreamUrl, sendPaced, streamResult, sttKey } from './stt.ts';

test('a vendor error result carries only the provider and HTTP status, never the body', async () => {
  const res = new Response('{"error":"Invalid key sk-proj-****abcd"}', { status: 401 });
  await assert.rejects(ok(res, 'nova-3'), (error: Error) => {
    assert.equal(error.message, 'nova-3 401');
    return true;
  });
});

test('a Flux stream that closes with no end of turn is a call error, not an empty transcript', () => {
  assert.throws(() => fluxResult([], []), /flux: closed with no end of turn/);
  assert.deepEqual(fluxResult(['Bonjour', 'madame'], [{ confidence: 0.5 }, { confidence: 1 }]), { text: 'Bonjour madame', confidence: 0.75 });
});

test('every streamed recogniser gets the same pacing: 80 ms frames at twice real time', async () => {
  const frames: number[] = [];
  const waits: number[] = [];
  await sendPaced(Buffer.alloc(6000), 16_000, (frame) => frames.push(frame.length), async (ms) => { waits.push(ms); });
  assert.deepEqual(frames, [2560, 2560, 880]);
  assert.deepEqual(waits, [40, 40, 40]);
});

test('a streamed recogniser that closes with no final is a call error; finals join in order', () => {
  assert.throws(() => streamResult('nova-3 stream', [], []), /nova-3 stream: closed with no final transcript/);
  assert.deepEqual(streamResult('nova-3 stream', ['Bonjour', '', 'madame'], [{ confidence: 0.5 }, { confidence: 1 }]), { text: 'Bonjour madame', confidence: 0.75 });
});

test('the streaming challengers use their own vendor key', () => {
  const env = { DEEPGRAM_API_KEY: 'dg', ELEVEN_API_KEY: 'el' };
  assert.equal(sttKey('nova3-fr-stream', env), 'dg');
  assert.equal(sttKey('scribe-stream', env), 'el');
});

test('Scribe realtime is asked for French at 16 kHz with a manual commit, and the key never rides in the URL', () => {
  const url = new URL(scribeStreamUrl());
  assert.equal(url.protocol, 'wss:');
  assert.equal(url.searchParams.get('model_id'), 'scribe_v2_realtime');
  assert.equal(url.searchParams.get('audio_format'), 'pcm_16000');
  assert.equal(url.searchParams.get('commit_strategy'), 'manual');
  assert.equal(url.searchParams.get('language_code'), 'fr');
  assert.equal([...url.searchParams.keys()].some((k) => /key|token/i.test(k)), false);
});

const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const wav = Buffer.concat([Buffer.from('RIFF'), u32(28 + 3200), Buffer.from('WAVE'), Buffer.from('data'), u32(3200), Buffer.alloc(3200)]);

test('a Scribe stream keeps its committed transcript when the socket then drops', async () => {
  // Seen live on 2026-11-30: after the commit's transcript, ElevenLabs drops the socket (1006).
  class DroppingScribe {
    onopen?: () => void;
    onmessage?: (event: { data: string }) => void;
    onerror?: () => void;
    onclose?: () => void;
    static headers: Record<string, string> | undefined;
    constructor(_url: string, opts: { headers?: Record<string, string> }) {
      DroppingScribe.headers = opts.headers;
      setTimeout(() => this.onopen?.(), 0);
    }
    send(data: string) {
      if (!JSON.parse(data).commit) return;
      setTimeout(() => {
        this.onmessage?.({ data: JSON.stringify({ message_type: 'committed_transcript', text: 'Je voudrais un café.' }) });
        this.onerror?.();
        this.onclose?.();
      }, 0);
    }
    close() {}
  }
  const result = await scribeStream(wav, 'k', DroppingScribe as unknown as typeof WebSocket);
  assert.equal(result.text, 'Je voudrais un café.');
  assert.equal(DroppingScribe.headers?.['xi-api-key'], 'k', 'the key rides in a header');
});

test('a stream the vendor closes before the end of the line is a call error, not a short transcript', async () => {
  // A final arrives mid-line, then the socket closes before the bench's commit or CloseStream.
  const closingEarly = (message: object) => class {
    binaryType = '';
    onopen?: () => void;
    onmessage?: (event: { data: string }) => void;
    onerror?: () => void;
    onclose?: () => void;
    constructor() {
      setTimeout(() => this.onopen?.(), 0);
      setTimeout(() => { this.onmessage?.({ data: JSON.stringify(message) }); this.onclose?.(); }, 100);
    }
    send() {}
    close() {}
  } as unknown as typeof WebSocket;
  await assert.rejects(
    scribeStream(wav, 'k', closingEarly({ message_type: 'committed_transcript', text: 'Je voudrais' })),
    /scribe stream: closed before the end of the line/,
  );
  await assert.rejects(
    nova3Stream(wav, 'k', closingEarly({ type: 'Results', is_final: true, channel: { alternatives: [{ transcript: 'Je voudrais' }] } })),
    /nova-3 stream: closed before the end of the line/,
  );
});

test('the bench saves each Flux word with its confidence', () => {
  const r = fluxResult(['Je prends le voiture.'], [{ word: 'Je', confidence: 0.99 }, { word: 'prends', confidence: 0.8 }, { word: 'le', confidence: 0.41 }, { word: 'voiture.', confidence: 0.9 }, { confidence: 0.5 }]);
  assert.deepEqual(r.words, [{ text: 'Je', confidence: 0.99 }, { text: 'prends', confidence: 0.8 }, { text: 'le', confidence: 0.41 }, { text: 'voiture.', confidence: 0.9 }]);
});
