import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { createTurnTiming, formatSessionLatency, formatTiming, formatVendorMetrics, mark, summarizeSessionLatency } from './timing.ts';

describe('turn timing', () => {
  test('a fully marked turn prints every segment in chronological order', () => {
    const t = createTurnTiming(3);
    mark(t, 'eou', 1000);
    mark(t, 'brainSent', 1120);
    mark(t, 'brainParsed', 2100);
    mark(t, 'sayCalled', 2110);
    mark(t, 'firstAudio', 2320);
    mark(t, 'speaking', 2350);
    t.cache = 'miss';

    assert.equal(
      formatTiming(t),
      '[luvani:latency] turn=3 eou→brain=120ms brain=980ms brain→say=10ms say→audio=210ms audio→speaking=30ms cache=miss',
    );
  });

  test('segments with a missing endpoint are omitted, not printed as zero', () => {
    const t = createTurnTiming(1);
    mark(t, 'eou', 500);
    mark(t, 'brainSent', 650);
    // brainParsed never happens: the brain segment and brain→say must both vanish.
    mark(t, 'sayCalled', 700);
    mark(t, 'firstAudio', 900);
    t.cache = 'hit';

    assert.equal(formatTiming(t), '[luvani:latency] turn=1 eou→brain=150ms say→audio=200ms cache=hit');
  });

  test('a turn with no marks and no cache still identifies itself', () => {
    assert.equal(formatTiming(createTurnTiming(7)), '[luvani:latency] turn=7');
  });

  test('segments come from timestamps, not from the order marks were made', () => {
    const t = createTurnTiming(2);
    // Marked out of order, as racing callbacks may: the arithmetic must not care.
    mark(t, 'firstAudio', 2320);
    mark(t, 'eou', 1000);
    mark(t, 'sayCalled', 2110);
    mark(t, 'brainSent', 1120);

    assert.equal(formatTiming(t), '[luvani:latency] turn=2 eou→brain=120ms say→audio=210ms');
  });

  test('the first mark for a stage wins; later ones are ignored', () => {
    const t = createTurnTiming(4);
    mark(t, 'sayCalled', 100);
    mark(t, 'firstAudio', 250);
    // A second sentence's first frame arrives later and must not move the mark.
    mark(t, 'firstAudio', 900);

    assert.equal(formatTiming(t), '[luvani:latency] turn=4 say→audio=150ms');
  });

  test('cache is only printed once it is known', () => {
    const t = createTurnTiming(5);
    assert.ok(!formatTiming(t).includes('cache='));
    t.cache = 'hit';
    assert.ok(formatTiming(t).endsWith('cache=hit'));
  });
});

describe('vendor metrics — H5', () => {
  test('the metrics line prices each vendor stage and omits what did not happen', () => {
    assert.equal(
      formatVendorMetrics({ type: 'tts_metrics', ttfbMs: 210.4, durationMs: 430, audioDurationMs: 1_900 }),
      '[luvani:metrics] tts ttfb=210ms synth=430ms audio=1900ms',
    );
    assert.equal(
      formatVendorMetrics({ type: 'eou_metrics', endOfUtteranceDelayMs: 340, transcriptionDelayMs: 120 }),
      '[luvani:metrics] eou eou=340ms transcript=120ms',
      'a stage with no measurement is left out, not printed as a zero',
    );
    assert.equal(formatVendorMetrics({ type: 'llm_metrics', ttfbMs: 980 }), '[luvani:metrics] llm ttfb=980ms');
  });

  test('a cancelled synthesis says so, because its numbers mean something else', () => {
    assert.match(formatVendorMetrics({ type: 'tts_metrics', ttfbMs: 90, cancelled: true })!, /cancelled$/);
  });

  test('a metrics payload with nothing usable in it prints nothing at all', () => {
    assert.equal(formatVendorMetrics({ type: 'vad_metrics' }), null);
    assert.equal(formatVendorMetrics({ type: 'tts_metrics' }), null);
    assert.equal(formatVendorMetrics({}), null);
    assert.equal(formatVendorMetrics({ type: 'tts_metrics', ttfbMs: Number.NaN }), null);
  });
});

describe('session latency summary (F1334)', () => {
  test("a session's latency summary gives p50 and p95 from speech end to first audio", () => {
    // Ten answered turns: speech end at 0, end of turn 600 ms later, first audio
    // (i + 1) * 100 ms after end of turn. Two turns never reached first audio:
    // one failed after the brain, one never got a speech end at all.
    const turns = Array.from({ length: 10 }, (_, i) => {
      const base = i * 10_000;
      return { speechEnd: base, turnEnd: base + 600, brainSent: base + 610, brainParsed: base + 610 + (i + 1) * 50,
        sayCalled: base + 610 + (i + 1) * 50 + 5, firstAudio: base + 600 + (i + 1) * 100 };
    });
    const failed = { speechEnd: 200_000, turnEnd: 200_700, brainSent: 200_710, brainParsed: 201_000 };
    const noSpeechEnd = { turnEnd: 300_000, brainSent: 300_010 };
    const summary = summarizeSessionLatency([...turns, failed, noSpeechEnd]);

    assert.equal(summary.turns, 12);
    assert.equal(summary.noFirstAudio, 2);
    // Nearest rank: p50 is the 5th of 10 samples, p95 the 10th.
    assert.deepEqual(summary.spans['speech-to-audio'], { n: 10, p50Ms: 1100, p95Ms: 1600 });
    assert.deepEqual(summary.spans['eot-to-audio'], { n: 10, p50Ms: 500, p95Ms: 1000 });
    // Turns without first audio still count for the stages they did reach.
    assert.deepEqual(summary.spans['speech-to-eot'], { n: 11, p50Ms: 600, p95Ms: 700 });
    assert.equal(summary.spans.brain.n, 11);
    assert.equal(summary.spans['eot-to-brain'].n, 12);
    assert.equal(summary.spans['say-to-audio'].n, 10);

    assert.match(formatSessionLatency(summary), /^\[luvani:session-latency\] turns=12 first-audio=10 no-first-audio=2 /);
    assert.match(formatSessionLatency(summary), / speech-to-audio-n=10 speech-to-audio-p50=1100ms speech-to-audio-p95=1600ms /);
  });

  test('a span whose end comes before its start is dropped, not counted as zero', () => {
    const summary = summarizeSessionLatency([{ speechEnd: 500, turnEnd: 400, firstAudio: 300 }]);
    assert.deepEqual(summary.spans['speech-to-audio'], { n: 0, p50Ms: null, p95Ms: null });
    assert.match(formatSessionLatency(summary), / speech-to-audio-n=0 eot-to-audio-n=0 /);
  });

  test('an empty session, or one where first audio is not measured, says so', () => {
    assert.match(formatSessionLatency(summarizeSessionLatency([])), /turns=0 first-audio=0 no-first-audio=0 /);
    const unmeasured = formatSessionLatency(summarizeSessionLatency([]), { firstAudioMeasured: false });
    assert.match(unmeasured, / audio-timing=unmeasured$/);
    const keys = unmeasured.split(' ').slice(1).map(part => part.split('=')[0]);
    assert.equal(new Set(keys).size, keys.length, 'no key appears twice in the line');
  });
});
