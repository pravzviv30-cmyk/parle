import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ZERO_USAGE, type CoachItem } from '@luvani/brain';

import { BRAIN_CONFIGS, asksToRepeat, barsSection, brainSources, brainTexts, configMetas, configRoutes, configSection, countsAsFlagged, errorClass, labelMap, replyHeard, scoreFinding, shownFindings, verifyFindings, type BarLine, type BrainResult, type ConfigLine, type ConfigMeta, type Finding, type Gate, type Label } from './configs.ts';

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

const coachItem = (kind: CoachItem['kind'], quote: string, better: string): CoachItem => ({ kind, quote, better, betterWritten: null, betterEn: '', why: '', weight: 'matters-now' });
type Bar = BarLine;
const bar = (over: Partial<Bar> & Pick<Bar, 'id'>): Bar => ({ type: 'control', control: true, said: '', errorSpan: null, fixedSpan: null, stt: {}, brain: {}, ...over });
const scored = (id: string, errorSpan: string | null, fixedSpan: string | null, quote: string, better: string, labels = new Map<string, Label>()) =>
  scoreFinding({ id, errorSpan, fixedSpan }, { quote, better }, labels);

test('a finding on the error span counts as right when its better contains the authored fix', () => {
  assert.equal(scored('g04', 'le voiture', 'la voiture', 'le voiture', 'la voiture'), 'right');
  assert.equal(scored('g04', 'le voiture', 'la voiture', 'Je prends le voiture', 'Je prends la voiture.'), 'right');
  assert.equal(scored('e01', 'je ai', "j'ai", 'je ai', "J’ai"), 'right');
  assert.equal(scored('g04', 'le voiture', 'la voiture', 'le voiture', 'le véhicule'), undefined);
});

test('a finding off the error span is scored from the label file and listed when unlabelled', () => {
  const labels = labelMap([{ id: 'a02', quote: 'Très bien', better: 'super', label: 'pointless' }, { id: 'c01', quote: 'x', better: 'y', label: '' }]);
  assert.equal(scored('c01', null, null, 'x', 'y', labels), undefined);
  assert.equal(scored('a02', 'actuellement', 'en fait', 'très bien', 'Super', labels), 'pointless');

  const f = (quote: string, better: string): Finding => ({ kind: 'grammar-slip', quote, better, weight: 'minor', onError: false, surface: 'recap' });
  const lines: Bar[] = [
    bar({ id: 'a02', type: 'anglicism', control: false, said: "Oui, c'était actuellement très bien.", errorSpan: 'actuellement', fixedSpan: 'en fait', brain: { gate: { oracle: turn([{ ...f('actuellement', 'en fait'), onError: true }, f('très bien', 'super')]) } } }),
    bar({ id: 'c04', said: "J'ai vingt-huit ans.", brain: { gate: { oracle: turn([f('vingt-huit ans', 'vingt-huit ans révolus')]) } } }),
  ];
  const { out, unlabelled } = barsSection(lines, ['gate'], labels, (_l, better, quote) => (quote === 'vingt-huit ans' ? false : undefined));
  assert.deepEqual(unlabelled.map((u) => [u.id, u.quote, u.better, u.terra]), [['c04', 'vingt-huit ans', 'vingt-huit ans révolus', 'no']]);
  assert.match(out.join('\n'), /\| Shown findings that are right \| exact words \| at least 95% \| 50% \(1\/2\), 1 unlabelled \|/);
  assert.match(out.join('\n'), /c04: "vingt-huit ans" → "vingt-huit ans révolus" \(terra, advisory: no\)/);
});

test('over a recogniser transcript an error counts as flagged only when the transcript kept the mistake', () => {
  const hit = turn([fix('une baguette')]);
  const line = (span: 'kept' | 'fixed' | 'lost') => bar({ id: 'g01', type: 'gender', control: false, errorSpan: 'un baguette', fixedSpan: 'une baguette', stt: { flux: { text: '', span } }, brain: {} });
  assert.equal(countsAsFlagged(line('kept'), 'flux', hit), true);
  assert.equal(countsAsFlagged(line('lost'), 'flux', hit), null);
  assert.equal(countsAsFlagged(line('fixed'), 'flux', hit), null);
  assert.equal(countsAsFlagged(line('lost'), 'oracle', hit), true);
  assert.equal(countsAsFlagged(line('kept'), 'flux', turn([])), false);

  const lines = [line('kept'), line('lost'), line('kept')].map((l, i) => ({ ...l, brain: { gate: { flux: i === 2 ? turn([]) : hit } } }));
  const { out } = barsSection(lines, ['gate'], new Map(), () => undefined);
  assert.match(out.join('\n'), /\| Flagged where Flux kept the mistake \| Flux \| at least 24 of 30 \| 1\/2 \|/);
});

test('the english-mix control expects a recast and is not counted as a false flag', () => {
  const recast = turn([{ ...fix('a croissant'), kind: 'english-to-french', onError: false }]);
  const lines: Bar[] = [
    bar({ id: 'x01', type: 'control-english-mix', brain: { gate: { oracle: recast } } }),
    bar({ id: 'x01', type: 'control-english-mix', brain: { gate: { oracle: turn([]) } } }),
    bar({ id: 'c01', brain: { gate: { oracle: turn([]) } } }),
  ];
  const text = barsSection(lines, ['gate'], new Map(), () => undefined).out.join('\n');
  assert.match(text, /\| True controls \(x01 apart\) with any finding \| exact words \| at most 2 of 48 \| 0\/1 \|/);
  assert.match(text, /\| x01 gets an english-to-french recast \| exact words \| 3 of 3 \| 1\/2 \|/);
});

test('the gate configuration shows only what the correction gate keeps, and records the withheld count and the ask-again', () => {
  const calls: unknown[] = [];
  const gate: Gate = (said, coach, asked) => {
    calls.push([said, coach.length, asked]);
    return { coach: coach.filter((c) => c.kind !== 'blocking-error'), withheld: coach.filter((c) => c.kind === 'blocking-error'), askAgain: coach.some((c) => c.kind === 'blocking-error') };
  };
  const coach = [coachItem('blocking-error', 'le voiture', 'la voiture'), coachItem('grammar-slip', 'le voiture', 'la voiture')];
  const gated = shownFindings(coach, 'Je prends le voiture.', 'le voiture', gate);
  assert.deepEqual(calls, [['Je prends le voiture.', 2, false]]);
  assert.deepEqual(gated.findings.map((f) => [f.kind, f.onError]), [['grammar-slip', true]]);
  assert.equal(gated.withheld, 1);
  assert.equal(gated.askAgain, true);
  const live = shownFindings(coach, 'Je prends le voiture.', 'le voiture');
  assert.equal(live.findings.length, 2);
  assert.equal(live.withheld, undefined);
  assert.ok(BRAIN_CONFIGS.includes('gate'));
});

test('ask-again replies that ask for a repeat, more volume or a slower pace, or remark on the pace, are counted', () => {
  for (const reply of ['Tu peux répéter ?', 'Redis-moi ça ?', 'Parle plus fort, je n\'entends pas.', 'Plus lentement, s\'il te plaît.', 'On reprend tranquillement.', 'Prends ton temps.', 'Could you say that again?', 'Speak up a little.', 'Slow down for me.']) {
    assert.equal(asksToRepeat(reply), true, reply);
  }
  for (const reply of ['Pardon, je me suis mal exprimée. Tu prends quoi pour aller au travail ?', 'Ah, et tu viens comment, le matin ?']) assert.equal(asksToRepeat(reply), false, reply);

  const ask = { ...turn([]), askAgain: true };
  const lines = [
    bar({ id: 'c15', brain: { gate: { flux: { ...ask, reply: 'On reprend tranquillement.' } } } }),
    bar({ id: 'c04', brain: { gate: { flux: { ...ask, reply: "Pardon, je me suis mal exprimée. Tu as quel âge ?" } } } }),
  ];
  const text = barsSection(lines, ['gate'], new Map(), () => undefined).out.join('\n');
  assert.match(text, /Ask-again replies that ask for a repeat, volume or pace \(must be 0\): 1 of 2/);
  assert.match(text, /- NO c15 flux: On reprend tranquillement\./);
});

test('an ask-again reply that fails the tone is replaced by the carry-on line, and the report counts the replacements', () => {
  const failing = { fr: 'Bonjour ! On reprend tranquillement. Tu peux me dire bonjour ?', en: 'Hello! Let us go over it gently.' };
  assert.deepEqual(replyHeard(failing, true), { reply: "On continue. Vas-y, je t'écoute.", toneReplaced: true });
  assert.deepEqual(replyHeard(failing, false), { reply: failing.fr });
  assert.deepEqual(replyHeard({ fr: 'Tu as quel âge ?', en: 'How old are you?' }, true), { reply: 'Tu as quel âge ?' });
  assert.deepEqual(replyHeard({ fr: 'Tu as quel âge ?', en: 'Take your time.' }, true).toneReplaced, true);

  const ask = { ...turn([]), askAgain: true };
  const lines = [
    bar({ id: 'e03', brain: { gate: { flux: { ...ask, ...replyHeard(failing, true) } } } }),
    bar({ id: 'c04', brain: { gate: { flux: { ...ask, reply: 'Tu as quel âge ?' } } } }),
  ];
  const text = barsSection(lines, ['gate'], new Map(), () => undefined).out.join('\n');
  assert.match(text, /Ask-again replies that ask for a repeat, volume or pace \(must be 0\): 0 of 2/);
  assert.match(text, /Model replies replaced by the code backstop: 1 of 2/);
});

test('the ask-again tone check does not flag particulier', () => {
  assert.equal(asksToRepeat('Vous cherchez quelque chose en particulier ?'), false);
  assert.equal(asksToRepeat('Articulez, s’il vous plaît.'), true);
});

test('the bench says R3 is not measured when no Flux words were saved', () => {
  const lines = [bar({ id: 'g01', type: 'gender', control: false, errorSpan: 'un baguette', fixedSpan: 'une baguette', stt: { flux: { text: '', span: 'kept' } }, brain: { gate: { flux: turn([fix('une baguette')]) } } })];
  const text = barsSection(lines, ['gate'], new Map(), () => undefined).out.join('\n');
  assert.match(text, /R3 not measured/);
  assert.doesNotMatch(text, /does not pass/);
});
