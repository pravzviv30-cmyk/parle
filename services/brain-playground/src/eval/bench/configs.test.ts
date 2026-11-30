import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ZERO_USAGE } from '@luvani/brain';

import { brainSources, brainTexts, configMetas, configRoutes, configSection, errorClass, verifyFindings, type BrainResult, type ConfigLine, type ConfigMeta, type Finding } from './configs.ts';

const fix = (better: string, onError = true): Finding => ({ kind: 'grammar', quote: 'un baguette', better, weight: 'major', onError, surface: 'inline' });
const turn = (findings: Finding[]): BrainResult => ({ quality: 'ok', reply: 'Voilà.', findings, flagged: findings.some((f) => f.onError) });

test('the bench report names the model and effort for each of its three brain configurations', () => {
  const metas: ConfigMeta[] = [
    { id: 'live', model: 'gpt-6-luna', effort: 'none', usd: 0.02 },
    { id: 'luna-low', model: 'gpt-6-luna', effort: 'low', usd: 0.04 },
    { id: 'talker+verifier', model: 'gpt-6-luna', effort: 'none', verifier: { model: 'gpt-5.6-terra', effort: 'low' }, usd: 0.03 },
  ];
  const liveWrong = turn([fix('une baguette'), fix('un pain')]);
  const lines: ConfigLine[] = [
    { control: false, said: 'Je voudrais un baguette.', brain: { live: { oracle: liveWrong }, 'luna-low': { oracle: turn([fix('une baguette')]) }, 'talker+verifier': { oracle: verifyFindings(liveWrong, (f) => f.better === 'une baguette') } } },
    { control: true, said: 'Bonjour.', brain: { live: { oracle: turn([fix('Bonjour', false)]) }, 'luna-low': { oracle: turn([]) }, 'talker+verifier': { oracle: turn([]) } } },
  ];
  const out = configSection(metas, lines, (_learner, better) => (better === 'une baguette' ? true : better === 'un pain' ? false : undefined)).join('\n');

  assert.match(out, /\*\*live\*\*: gpt-6-luna at none\./);
  assert.match(out, /\*\*luna-low\*\*: gpt-6-luna at low\./);
  assert.match(out, /\*\*talker\+verifier\*\*: gpt-6-luna at none, verifier gpt-5\.6-terra at low\./);
  assert.match(out, /advisory/);
  const row = (id: string) => out.split('\n').find((l) => l.startsWith(`| ${id} |`))!;
  assert.equal(row('live'), '| live | gpt-6-luna at none | oracle | 100% (1/1) | 100% (1/1) | 3 | 0 | 0 | 50% (1/2) | $0.0100 | $0.0000 | 0 |');
  assert.equal(row('luna-low'), '| luna-low | gpt-6-luna at low | oracle | 100% (1/1) | 0% (0/1) | 1 | 0 | 0 | 100% (1/1) | $0.0200 | $0.0100 | 0 |');
  assert.equal(row('talker+verifier'), '| talker+verifier | gpt-6-luna at none, verifier gpt-5.6-terra at low | oracle | 100% (1/1) | 0% (0/1) | 1 | 0 | 1 | 100% (1/1) | $0.0150 | $0.0050 | 0 |');
});

test('a brain or judge call error is recorded as its class or status, never the API text', () => {
  const api = new Error('Incorrect API key provided: sk-proj-****abcd');
  assert.equal(errorClass(api), 'Error');
  assert.equal(errorClass(Object.assign(new Error('quota text'), { status: 429 })), 'Error 429');
  class BrainParseError extends Error { override name = 'BrainParseError'; }
  assert.equal(errorClass(new BrainParseError('raw model output')), 'BrainParseError');
  assert.equal(errorClass('a thrown string with text'), 'unknown');
});

test('a correction verdict is looked up by the learner line and the better together', () => {
  const metas: ConfigMeta[] = [{ id: 'live', model: 'gpt-6-luna', effort: 'none', usd: 0 }];
  const lines: ConfigLine[] = [
    { control: false, said: 'Je voudrais un baguette.', brain: { live: { oracle: turn([fix('une baguette')]) } } },
    { control: false, said: 'Il mange un baguette.', brain: { live: { oracle: turn([fix('une baguette')]) } } },
  ];
  const out = configSection(metas, lines, (learner, better) => (better === 'une baguette' ? learner.startsWith('Je') : undefined)).join('\n');
  assert.match(out, /\| 50% \(1\/2\) \| \$/);
});

test('with production routing, live answers at none, luna-low at low and the verifier on terra at low', () => {
  const routes = configRoutes({});
  assert.deepEqual([routes.live.model, routes.live.effort], ['gpt-6-luna', 'none']);
  assert.deepEqual([routes.low.model, routes.low.effort], ['gpt-6-luna', 'low']);
  assert.deepEqual([routes.judge.model, routes.judge.effort], ['gpt-5.6-terra', 'low']);
  assert.equal(routes.low.routing.turn.effort, 'low');

  const stamped = (model: string) => ({ ...ZERO_USAGE, inputTokens: 10, model });
  const metas = configMetas(['live', 'luna-low', 'talker+verifier'], routes, {
    live: { usage: stamped('gpt-6-luna'), usd: 0.01 },
    low: { usage: stamped('gpt-6-luna'), usd: 0.02 },
    verifier: { usage: ZERO_USAGE, usd: 0 },
  });
  assert.deepEqual(metas, [
    { id: 'live', model: 'gpt-6-luna', effort: 'none', usd: 0.01 },
    { id: 'luna-low', model: 'gpt-6-luna', effort: 'low', usd: 0.02 },
    { id: 'talker+verifier', model: 'gpt-6-luna', effort: 'none', verifier: { model: 'gpt-5.6-terra (no calls)', effort: 'low' }, usd: 0.01 },
  ]);
});

test('brainTexts takes oracle from the said line and each requested provider\'s saved text, leaving out an errored one', () => {
  const stt = { flux: { text: 'je voudrais une baguette' }, 'scribe-stream': { error: 'Error 1006' }, 'nova3-fr-stream': { text: 'bonjour' } };
  assert.deepEqual(brainTexts('Je voudrais un baguette.', stt, ['oracle', 'flux', 'scribe-stream']), { oracle: 'Je voudrais un baguette.', flux: 'je voudrais une baguette' });
  assert.deepEqual(brainTexts('Salut.', stt, ['nova3-fr-stream']), { 'nova3-fr-stream': 'bonjour' });
  assert.deepEqual(brainTexts('Salut.', {}, ['oracle', 'flux']), { oracle: 'Salut.' });
});

test('brainSources defaults to oracle and flux, and refuses a name that is not oracle or a provider that ran', () => {
  assert.deepEqual(brainSources(undefined, ['flux']), ['oracle', 'flux']);
  assert.deepEqual(brainSources('flux, scribe-stream', ['flux', 'scribe-stream']), ['flux', 'scribe-stream']);
  assert.throws(() => brainSources('flux,whisper', ['flux']), /whisper/);
  assert.throws(() => brainSources('flux,scribe-stream', ['flux']), /scribe-stream/);
});

test('configSection given other sources emits one row per configuration per source, in that order, with no oracle row', () => {
  const metas: ConfigMeta[] = [{ id: 'live', model: 'gpt-6-luna', effort: 'none', usd: 0.02 }, { id: 'luna-low', model: 'gpt-6-luna', effort: 'low', usd: 0.04 }];
  const both = (f: Finding[]) => ({ flux: turn(f), 'scribe-stream': turn(f) });
  const lines: ConfigLine[] = [{ control: false, said: 'Je voudrais un baguette.', brain: { live: { ...both([fix('une baguette')]), oracle: turn([]) }, 'luna-low': both([]) } }];
  const rows = configSection(metas, lines, () => undefined, ['flux', 'scribe-stream']).filter((l) => /^\| (live|luna-low) \|/.test(l));
  assert.deepEqual(rows.map((r) => r.split(' | ').slice(0, 3).join(' | ')), ['| live | gpt-6-luna at none | flux', '| live | gpt-6-luna at none | scribe-stream', '| luna-low | gpt-6-luna at low | flux', '| luna-low | gpt-6-luna at low | scribe-stream']);
});
