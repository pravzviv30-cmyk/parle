import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createConversation, integrateTurn, missionTasksFor, type ConversationState } from './conversation.ts';
import { missionFrame } from '../missions/frames.ts';
import { sampleTurn } from '../contract/samples.ts';

const frame = missionFrame('mission:premier-cafe')!;
const learner = { cefr: 'A1', confidence: 'low', watchFor: [], lastRung: null, sessions: 0, name: null } as const;
function fresh(): ConversationState {
  return createConversation(frame, { ...learner, watchFor: [] }, { strictness: 'balanced', maxTurns: 24, mission: true, missionId: 'mission:premier-cafe' });
}
function success(state = fresh()) {
  return sampleTurn({ scene: { beat: state.currentBeat, beatDone: true, goalMet: true } });
}
const spoke = { type: 'spoke', text: 'Bonjour, un café, s’il vous plaît.' } as const;

test('authored task observations start unticked and credit the pre-turn goal rather than the next position', () => {
  const state = fresh();
  assert.deepEqual(missionTasksFor(state)!.items.map(item => item.achieved), [false, false, false]);
  const next = integrateTurn(state, spoke, success());
  assert.notEqual(next.state.currentBeat, state.currentBeat);
  assert.deepEqual(next.view.missionTasks!.items.map(item => item.achieved), [true, false, false]);
  assert.deepEqual(state.evidencedBeatIds, []);
  assert.deepEqual(fresh().evidencedBeatIds, [], 'a replay inherits no session ticks');
});

test('uncertain false English rescued empty and steered turns cannot credit a task', () => {
  for (const goalMet of [false, null, undefined]) {
    const turn = success();
    if (goalMet === undefined) delete (turn.scene as { goalMet?: boolean | null }).goalMet;
    else turn.scene.goalMet = goalMet;
    assert.deepEqual(integrateTurn(fresh(), spoke, turn).state.evidencedBeatIds, []);
  }
  const state = fresh();
  for (const turn of [
    { ...success(), topicShift: { en: 'Weekend', fr: 'Le week-end' } },
    { ...success(), assessment: { ...success().assessment, language: 'english' as const } },
    { ...success(), assessment: { ...success().assessment, understood: false } },
    { ...success(), assessment: { ...success().assessment, taskAchieved: false } },
  ]) assert.deepEqual(integrateTurn(state, spoke, turn).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn(state, { type: 'help' }, success()).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn(state, { type: 'silence', durationMs: 5000 }, success()).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn(state, { type: 'spoke', text: ' ' }, success()).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn({ ...state, directive: { ...state.directive, rescued: true }, frenchGiven: true }, spoke, success()).state.evidencedBeatIds, []);
});

test('forced movement can finish the scene spine without inventing achieved tasks', () => {
  let state = fresh();
  for (let i = 0; i < frame.beats.length; i++) {
    state = { ...state, forceAdvance: true };
    state = integrateTurn(state, spoke, success(state)).state;
  }
  assert.equal(state.missionDone, true, 'existing scene movement is preserved');
  assert.deepEqual(missionTasksFor(state)!.items.map(item => item.achieved), [false, false, false]);
});

test('successful authored goals produce a full list and generated scenes have none', () => {
  let state = fresh();
  for (const text of ['Bonjour, un café, s’il vous plaît.', 'Sur place, merci.', 'Par carte, s’il vous plaît.']) {
    state = integrateTurn(state, { type: 'spoke', text }, success(state)).state;
  }
  assert.equal(state.missionDone, true);
  assert.ok(missionTasksFor(state)!.items.every(item => item.achieved));
  const generated = createConversation(frame, { ...learner, watchFor: [] }, { strictness: 'balanced', maxTurns: 24 });
  assert.equal(missionTasksFor(generated), null);
  assert.equal(Object.hasOwn(integrateTurn(generated, spoke, success(generated)).view, 'missionTasks'), false);
});

// F928. A typed scene's silence clock (TEXT_SILENCE_MS) reveals the support the
// turn already carried and asks no model, so on a fresh exchange it shows only
// the English intent hint. No French was modelled.
test('a typed turn that meets an objective ticks it', async () => {
  const { applyNonSpokenInput } = await import('./conversation.ts');
  const control = integrateTurn(fresh(), spoke, success());
  assert.deepEqual(control.state.evidencedBeatIds, ['greet-and-order'], 'control: no rescue before the answer');
  const { state: hinted, view } = applyNonSpokenInput(fresh(), { type: 'silence', durationMs: 12_000 });
  assert.equal(view.supportView.kind, 'hint', 'the reveal-only rescue showed the English hint, not French');
  const after = integrateTurn(hinted, spoke, success(hinted));
  assert.deepEqual(after.state.evidencedBeatIds, [hinted.currentBeat]);
  assert.deepEqual(after.view.missionTasks!.items.map(item => item.achieved), [true, false, false]);
});

test('a typed answer copying the just-revealed line does not tick it', async () => {
  const { applyNonSpokenInput } = await import('./conversation.ts');
  const { state: hinted } = applyNonSpokenInput(fresh(), { type: 'help' });
  const { state: shown, view } = applyNonSpokenInput(hinted, { type: 'silence', durationMs: 12_000 });
  assert.equal(view.supportView.kind, 'full-line');
  if (view.supportView.kind !== 'full-line') return;
  const copied = integrateTurn(shown, { type: 'spoke', text: view.supportView.written ?? view.supportView.line }, success(shown));
  assert.deepEqual(copied.state.evidencedBeatIds, [], 'the French was on screen');
  // A tutor turn answering the rescue models the line too, even after a hint only.
  const modelled = integrateTurn(hinted, { type: 'help' }, success(hinted)).state;
  assert.deepEqual(integrateTurn(modelled, spoke, success(modelled)).state.evidencedBeatIds, []);
  // A checkpoint from before the flag existed keeps the stricter rule.
  const legacy = { ...hinted } as ConversationState;
  delete (legacy as { frenchGiven?: boolean }).frenchGiven;
  assert.deepEqual(integrateTurn(legacy, spoke, success(legacy)).state.evidencedBeatIds, []);
});

// F949. Live, the model names in scene.beat where the scene goes AFTER this
// turn. goalMet observes the beat that was current before it, so the tick is
// about that source beat whatever scene.beat and beatDone say.
test('a goal ticks when the learner meets it even as the model moves the scene on', () => {
  const nextBeat = frame.beats[1]!.id;
  for (const beatDone of [true, false]) {
    const state = fresh();
    const turn = sampleTurn({ scene: { beat: nextBeat, beatDone, goalMet: true } });
    const next = integrateTurn(state, spoke, turn).state;
    assert.deepEqual(next.evidencedBeatIds, [state.currentBeat], `beatDone ${beatDone}`);
  }
  const moved = (_state: ConversationState) => sampleTurn({ scene: { beat: nextBeat, beatDone: false, goalMet: true } });
  // Guards that stay: goalMet not true, rescue, forceAdvance, topic shift, English, non-mission.
  for (const goalMet of [false, null]) {
    assert.deepEqual(integrateTurn(fresh(), spoke, sampleTurn({ scene: { beat: nextBeat, beatDone: true, goalMet } })).state.evidencedBeatIds, []);
  }
  const state = fresh();
  assert.deepEqual(integrateTurn({ ...state, directive: { ...state.directive, rescued: true }, frenchGiven: true }, spoke, moved(state)).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn({ ...state, forceAdvance: true }, spoke, moved(state)).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn(state, spoke, { ...moved(state), topicShift: { en: 'Weekend', fr: 'Le week-end' } }).state.evidencedBeatIds, []);
  assert.deepEqual(integrateTurn(state, spoke, { ...moved(state), assessment: { ...moved(state).assessment, language: 'english' as const } }).state.evidencedBeatIds, []);
  const generated = createConversation(frame, { ...learner, watchFor: [] }, { strictness: 'balanced', maxTurns: 24 });
  assert.deepEqual(integrateTurn(generated, spoke, moved(generated)).state.evidencedBeatIds, []);
  // A beat already evidenced is not added twice.
  // The scene must still be on that beat for the second turn to test anything.
  const once = integrateTurn(state, spoke, sampleTurn({ scene: { beat: state.currentBeat, beatDone: false, goalMet: true } })).state;
  assert.equal(once.currentBeat, state.currentBeat, 'precondition: still on the evidenced beat');
  const twice = integrateTurn(once, spoke, moved(once)).state;
  assert.equal(twice.evidencedBeatIds.filter(id => id === state.currentBeat).length, 1);
});

// F971. Live, the model names in scene.beat the beat the reply moves TO and
// reports beatDone about that one, so a met goal came back beatDone false and
// the engine stayed one beat behind: every later goal was judged against the
// wrong aim and never ticked.
const [greet, sayWhere, pay] = frame.beats.map(b => b.id) as [string, string, string];
const live = (beat: string, beatDone: boolean, sceneDone = false) =>
  sampleTurn({ scene: { beat, beatDone, goalMet: true, sceneDone } });

test('a learner who answers each line in turn sees each goal tick, even when the model names the next beat without marking the last one done', () => {
  let state = fresh();
  state = integrateTurn(state, { type: 'spoke', text: 'Bonjour, un café, s’il vous plaît.' }, live(sayWhere, false)).state;
  assert.equal(state.currentBeat, sayWhere, 'the next reply is about where to sit, so that is the aim judged next');
  state = integrateTurn(state, { type: 'spoke', text: 'Sur place, merci.' }, live(pay, false)).state;
  assert.equal(state.currentBeat, pay);
  state = integrateTurn(state, { type: 'spoke', text: 'Par carte, s’il vous plaît.' }, live(pay, true, true)).state;
  assert.deepEqual(state.evidencedBeatIds, [greet, sayWhere, pay], 'each goal was met on its own turn');
  assert.equal(state.missionDone, true, 'every beat finished, so the mission is complete');
});

test('naming the next beat moves the scene on only for a turn the learner earned, and never backwards', () => {
  const state = fresh();
  const rescued = { ...state, directive: { ...state.directive, rescued: true }, frenchGiven: true };
  assert.equal(integrateTurn(rescued, spoke, live(sayWhere, false)).state.currentBeat, greet, 'a rescued turn has not said the line yet');
  const english = { ...live(sayWhere, false), assessment: { ...live(sayWhere, false).assessment, language: 'english' as const } };
  assert.equal(integrateTurn(state, spoke, english).state.currentBeat, greet, 'English re-invites the beat');
  const atPay = integrateTurn(integrateTurn(state, spoke, live(sayWhere, true)).state, spoke, live(pay, true)).state;
  assert.equal(atPay.currentBeat, pay);
  assert.equal(integrateTurn(atPay, spoke, live(greet, false)).state.currentBeat, pay, 'an earlier beat changes nothing');
  assert.equal(integrateTurn(state, spoke, live('no-such-beat', false)).state.currentBeat, greet, 'an unknown beat changes nothing');
  for (const goalMet of [false, null]) {
    assert.equal(integrateTurn(state, spoke, sampleTurn({ scene: { beat: sayWhere, beatDone: false, goalMet } })).state.currentBeat, greet, 'a goal the tutor did not see met is not finished by aiming ahead');
  }
  const skipped = integrateTurn(state, spoke, live(pay, false)).state;
  assert.equal(skipped.currentBeat, pay, 'the next reply is about the beat the model named');
  assert.deepEqual(skipped.evidencedBeatIds, [greet], 'a skipped beat is not evidenced');
});

test('a partly right answer that moves the scene on is not counted as another try at the same line', () => {
  const state = fresh();
  const mixed = { ...live(sayWhere, false), assessment: { ...live(sayWhere, false).assessment, language: 'mixed' as const } };
  const next = integrateTurn(state, spoke, mixed).state;
  assert.equal(next.attemptsOnBeat, 0, 'the beat finished, so no attempt is carried');
  assert.equal(next.currentBeat, sayWhere);
});

test('naming a later beat moves the scene on only when the turn would also tick the goal', () => {
  const state = fresh();
  const base = live(sayWhere, false);
  for (const [why, turn] of [
    ['the task was not achieved', { ...base, assessment: { ...base.assessment, taskAchieved: false } }],
    ['the learner was not understood', { ...base, assessment: { ...base.assessment, understood: false } }],
    ['the talk shifted topic', { ...base, topicShift: { en: 'Weekend', fr: 'Le week-end' } }],
    ['the learner reached for English', { ...base, assessment: { ...base.assessment, language: 'english' as const } }],
  ] as const) {
    assert.equal(integrateTurn(state, spoke, turn).state.currentBeat, greet, `${why}, so the beat is not finished by aiming ahead`);
  }
});

test('a scene outside a mission keeps its old pace when the tutor aims ahead', () => {
  const generated = createConversation(frame, { ...learner, watchFor: [] }, { strictness: 'balanced', maxTurns: 24 });
  const next = integrateTurn(generated, spoke, live(pay, false)).state;
  assert.equal(next.currentBeat, generated.currentBeat, 'only beatDone moves a generated scene');
});

test('a rescued learner whose attempts ran out moves on exactly one line, however far the tutor aims', () => {
  const state = fresh();
  const stuck = { ...state, forceAdvance: true, directive: { ...state.directive, rescued: true }, frenchGiven: true };
  const next = integrateTurn(stuck, spoke, live(pay, false)).state;
  assert.equal(next.currentBeat, sayWhere, 'the cap moves one beat; a rescue earns no skip');
  assert.deepEqual(next.evidencedBeatIds, []);
});

test('a learner whose attempts ran out and then answers well still moves on one line, not past a goal they never met', () => {
  const state = fresh();
  const next = integrateTurn({ ...state, forceAdvance: true }, spoke, live(pay, false)).state;
  assert.equal(next.currentBeat, sayWhere, 'the cap withholds the tick, so it earns no skip either');
  assert.deepEqual(next.evidencedBeatIds, []);
});

// F1341. A beat the attempt cap moved the learner past was walked with help:
// recorded under the passport's existing name, never counted as achieved.
test('a forced advance is recorded as helped, not as achieved', () => {
  const state = fresh();
  const forced = integrateTurn({ ...state, forceAdvance: true }, spoke, success(state)).state;
  assert.notEqual(forced.currentBeat, state.currentBeat, 'the cap moved the scene on');
  const [first, second] = missionTasksFor(forced)!.items;
  assert.equal(first!.achieved, false);
  assert.equal(first!.state, 'with-help');
  assert.equal(Object.hasOwn(second!, 'state'), false, 'a beat not yet reached carries no state');
  // An earned beat is achieved, not helped; a beat the model walked past without the cap is neither.
  const earned = integrateTurn(state, spoke, success(state)).state;
  assert.equal(Object.hasOwn(missionTasksFor(earned)!.items[0]!, 'state'), false);
  const walked = integrateTurn(state, spoke, sampleTurn({ scene: { beat: state.currentBeat, beatDone: true, goalMet: false } })).state;
  assert.notEqual(walked.currentBeat, state.currentBeat);
  assert.equal(Object.hasOwn(missionTasksFor(walked)!.items[0]!, 'state'), false);
});

test('a goal the learner met is achieved, never with-help, even when the cap moved them on', () => {
  const state = fresh();
  const first = state.frame.beats[0]!.id;
  // Met on an earlier turn, then the cap rose on the same beat before it advanced.
  const forced = integrateTurn({ ...state, evidencedBeatIds: [first], forceAdvance: true }, spoke, sampleTurn({ scene: { beat: first, beatDone: false, goalMet: false } })).state;
  assert.notEqual(forced.currentBeat, first, 'the cap moved the scene on');
  assert.deepEqual(forced.helpedBeatIds ?? [], [], 'an evidenced beat is not recorded as helped');
  // And if a state ever carries both, the reader shows achieved.
  const both: ConversationState = { ...state, evidencedBeatIds: [first], helpedBeatIds: [first] };
  const item = missionTasksFor(both)!.items[0]!;
  assert.equal(item.achieved, true);
  assert.equal(Object.hasOwn(item, 'state'), false);
});

test('a beat already finished is never recorded as helped, however long the talk goes on', () => {
  const state = fresh();
  const done = Object.fromEntries(state.frame.beats.map((b) => [b.id, 'done' as const]));
  const last = state.frame.beats[state.frame.beats.length - 1]!.id;
  // Every beat walked past without evidence, the mission over, and the learner still talking until the cap rises.
  let after: ConversationState = { ...state, beatStatus: done, currentBeat: last, evidencedBeatIds: [], forceAdvance: true };
  after = integrateTurn(after, spoke, sampleTurn({ scene: { beat: last, beatDone: false, goalMet: false } })).state;
  after = integrateTurn({ ...after, forceAdvance: true }, spoke, sampleTurn({ scene: { beat: last, beatDone: false, goalMet: false } })).state;
  assert.deepEqual(after.helpedBeatIds ?? [], [], 'the cap moved nobody past a beat that was already done');
  assert.equal(Object.hasOwn(missionTasksFor(after)!.items.at(-1)!, 'state'), false);
});
