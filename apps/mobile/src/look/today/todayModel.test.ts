import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { TODAY_LOOK_COPY as C, todayScreen, type TodayInput } from './todayModel.ts';

const base: TodayInput = {
  read: 'ready', lead: 'scene',
  scene: { label: null, title: 'Au café', titleLang: 'fr', line: 'About 3 minutes, scene 1 of 3' },
  start: { label: 'Start speaking', alt: 'Type instead', held: null },
  fix: null, offline: { notice: "You're offline. Here's something you can do without a connection.", checking: false },
  free: { when: 'Thursday at 9:00 am', message: '' }, held: null,
  streak: { lifetimeDays: 5, current: 3, practisedToday: false },
  goal: { minutes: 6, target: 10, met: false },
  week: [true, true, true, false, false, false, false], todayIndex: 3, savedToday: 3,
  review: { title: 'Review 3 phrases', phrases: ['un crème', 'une carafe d’eau', 'sur place ou à emporter', 'extra'] },
  phrase: { fr: 'Je voudrais un café.' }, cafe: true,
  quests: { done: 1, rows: [{ id: 'a', title: 'Finish a practice', trailing: '+10 XP', complete: true }] },
};
const at = (patch: Partial<TodayInput>) => todayScreen({ ...base, ...patch });

describe('Today in the new look (Today.dc.html)', () => {
  test('first day: Cloud waves standing, Next up, Day 1 starts here, start in the lead', () => {
    const s = at({ streak: { lifetimeDays: 0, current: 0, practisedToday: false }, goal: { minutes: 0, target: 10, met: false } });
    assert.equal(s.state, 'first-day');
    assert.deepEqual(s.cloud, { mood: 'wave', pose: 'stand' });
    assert.equal(s.lead.label, C.nextUp);
    assert.equal(s.week?.left, C.day1);
    assert.deepEqual(s.primary, { label: 'Start speaking', action: 'start' });
    assert.equal(s.primaryIn, 'lead');
    // The boards draw the other way in as a link under the filled button (HeroCitron, Today).
    assert.deepEqual(s.lead.link, { label: 'Type instead', action: 'startAlt' });
    assert.equal(s.lead.quiet, null);
  });
  test('back after a gap: wow walk; Welcome back, or the scene\'s own resume label', () => {
    const gap = { streak: { lifetimeDays: 5, current: 0, practisedToday: false } };
    const s = at(gap);
    assert.equal(s.state, 'gap');
    assert.deepEqual(s.cloud, { mood: 'wow', pose: 'walk' });
    assert.equal(s.lead.label, C.welcomeBack);
    assert.equal(s.week?.left, '5 practice days so far');
    const resume = at({ ...gap, scene: { ...base.scene!, label: C.resume } });
    assert.equal(resume.lead.label, 'Pick up where you left off');
  });
  test('a normal day: idle sit, the week in one line with the goal', () => {
    const s = at({});
    assert.equal(s.state, 'day');
    assert.deepEqual(s.cloud, { mood: 'idle', pose: 'sit' });
    assert.equal(s.week?.left, '3 of 7 days');
    assert.equal(s.week?.right, '6 of 10 min');
  });
  test('done by day: proud sit, no filled button, À demain. is the answer, review quiet', () => {
    const s = at({ goal: { minutes: 6, target: 10, met: true }, streak: { lifetimeDays: 5, current: 3, practisedToday: true } });
    assert.equal(s.state, 'done');
    assert.deepEqual(s.cloud, { mood: 'proud', pose: 'sit' });
    assert.equal(s.primary, null);
    assert.equal(s.lead.title, '6 minutes of French.');
    assert.deepEqual(s.lead.lines, ['You saved 3 new phrases.']);
    assert.equal(s.lead.closing, 'À demain.');
    assert.deepEqual(s.lead.quiet, { label: 'Review 3 phrases', action: 'review' });
    assert.equal(s.after, null);
  });
  test('done without a review says today\'s phrase; one minute and none read plainly', () => {
    const s = at({ goal: { minutes: 1, target: 1, met: true }, review: null, savedToday: 0 });
    assert.equal(s.lead.title, '1 minute of French.');
    assert.deepEqual(s.lead.lines, []);
    assert.equal(s.lead.quiet?.action, 'phrase');
  });
  test('below the fold: After this is a sun card with three French chips; the three with Cloud peeking; no Coming up', () => {
    const s = at({});
    assert.deepEqual(s.after, { label: C.afterThis, title: 'Review 3 phrases', chips: ['un crème', 'une carafe d’eau', 'sur place ou à emporter'], action: 'review' });
    assert.deepEqual(s.threeCloud, { mood: 'curious', pose: 'peek' });
    assert.equal(s.three?.rows.length, 1);
    assert.ok(!('comingUp' in s));
  });
  test('loading: blocks only, no Cloud, no button, nothing below', () => {
    const s = at({ read: 'loading' });
    assert.equal(s.state, 'loading');
    assert.equal(s.cloud, null);
    assert.equal(s.primary, null);
    assert.equal(s.lead.kind, 'blocks');
    assert.equal(s.after, null); assert.equal(s.three, null); assert.equal(s.week, null);
  });
  test('could not load: oops sit; the retry is the one filled button (P1), the phrase quiet', () => {
    const s = at({ read: 'failed' });
    assert.equal(s.state, 'failed');
    assert.deepEqual(s.cloud, { mood: 'oops', pose: 'sit' });
    assert.deepEqual(s.primary, { label: C.retry, action: 'retry' });
    assert.deepEqual(s.lead.quiet, { label: C.phrase, action: 'phrase' });
    assert.equal(s.three, null);
  });
  test('offline: calm sit, the café line filled at Starter, Check again quiet', () => {
    const s = at({ lead: 'local' });
    assert.equal(s.state, 'offline');
    assert.deepEqual(s.cloud, { mood: 'calm', pose: 'sit' });
    assert.deepEqual(s.primary, { label: C.tryLine, action: 'cafe' });
    assert.deepEqual(s.lead.quiet, { label: C.checkAgain, action: 'recheck' });
    const past = at({ lead: 'local', cafe: false });
    assert.equal(past.primary, null);
    assert.equal(at({ lead: 'local', offline: { ...base.offline, checking: true } }).lead.quiet?.label, C.checking);
  });
  test('free time used: encourage stand, when first, offline practice filled, See the plans a quiet link', () => {
    const s = at({ lead: 'plans' });
    assert.equal(s.state, 'free-used');
    assert.deepEqual(s.cloud, { mood: 'encourage', pose: 'stand' });
    assert.equal(s.lead.title, C.freeReady);
    assert.equal(s.lead.when, 'Thursday at 9:00 am');
    assert.deepEqual(s.lead.lines, [C.untilThen, C.keeps]);
    assert.deepEqual(s.primary, { label: C.cafe, action: 'cafe' });
    assert.deepEqual(s.lead.link, { label: C.plans, action: 'plans' });
    assert.equal((s.lead.lines as string[]).includes('Ready for more speaking time?'), false);
    const noTime = at({ lead: 'plans', free: { when: null, message: 'Your free conversation is used for now. Practice and review still work offline.' } });
    assert.equal(noTime.lead.when, null);
    assert.equal(noTime.lead.lines[0], 'Your free conversation is used for now. Practice and review still work offline.');
    const past = at({ lead: 'plans', cafe: false });
    assert.deepEqual(past.primary, { label: 'Review 3 phrases', action: 'review' });
    assert.equal(past.after?.action, 'phrase');
  });
  test('every state has at most one filled button', () => {
    for (const lead of ['scene', 'local', 'plans', 'lapsed', 'outOfTime', 'explore', 'fix', 'starter'] as const) {
      const s = at({ lead, held: { title: 'Your paid plan has ended.', message: 'Practice and review still work offline.', plans: true }, fix: { title: 'I would like a coffee.', line: 'One fix', action: 'Say it better, then compare' } });
      assert.ok(s.primary === null || typeof s.primary.label === 'string');
      if (s.lead.quiet) assert.notEqual(s.lead.quiet.action, s.primary?.action);
    }
  });
  test('undrawn leads keep the old words: held, Explore, one fix', () => {
    const held = at({ lead: 'outOfTime', held: { title: "You've used this month's speaking time", message: 'Fresh minutes on 27 October. Until then, practise offline.', plans: false } });
    assert.equal(held.state, 'held'); assert.equal(held.lead.link, null);
    const lapsed = at({ lead: 'lapsed', held: { title: 'Your paid plan has ended.', message: 'Practice and review still work offline.', plans: true } });
    assert.deepEqual(lapsed.lead.link, { label: C.plans, action: 'plans' });
    const ex = at({ lead: 'explore', scene: null });
    assert.deepEqual(ex.primary, { label: C.openExplore, action: 'explore' });
    const fix = at({ lead: 'fix', fix: { title: 'I would like a coffee.', line: 'One fix: how would you say this in French?', action: 'Say it better, then compare' } });
    assert.deepEqual(fix.primary, { label: 'Say it better, then compare', action: 'fix' });
  });
});
