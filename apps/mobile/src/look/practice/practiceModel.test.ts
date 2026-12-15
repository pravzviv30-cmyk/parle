/**
 * Practice in the new look (stage 6, S3; board Tabs, the Practice cells;
 * per-screen.md "Tabs"). Which state the screen is in, its one primary at
 * most, Cloud's mood and pose per state, and the board's facts. Every lock is
 * the old tab's model's own (practiceTabView.ts), never decided here.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  answerCurrent,
  buildConversationPack,
  buildPracticeSession,
  newCard,
  phraseKeyOf,
  type ConversationPack,
  type DrillExercise,
  type ReviewCard,
} from '@luvani/core';

import type { LockedFeature } from '../../access/featureAccess.ts';
import { packSelection } from '../../practice/recommendation.ts';
import { toSessionRecord } from '../../practice/sessionStore.ts';
import { PATTERN_FREE } from '../../practice/practiceTabView.ts';
import type { SoundLead } from '../../practice/soundLead.ts';
import { CONTINUE_PRACTICE, SEARCH_FROM, practiceLook, type PracticeLookInput } from './practiceModel.ts';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const locked = (_f: LockedFeature) => 'locked' as const;
const open = (_f: LockedFeature) => 'unlocked' as const;
const LINES = ['un crème', 'une carafe d’eau', 'l’addition'];

const card = (fr: string): ReviewCard =>
  ({ ...newCard({ id: phraseKeyOf(fr), kind: 'vocab', front: fr, back: 'x', context: '', ipa: '' }, NOW - 10 * DAY), due: NOW + 3 * DAY });
const exercise = (fr: string): DrillExercise =>
  ({ id: `t:${phraseKeyOf(fr)}`, phraseKey: phraseKeyOf(fr), difficulty: 'production', kind: 'translate', fr, en: `meaning ${fr}`, direction: 'en-fr', accepted: [fr] });
function pack(id: string, daysAgo = 1, corrections: ConversationPack['corrections'] = []): ConversationPack {
  return buildConversationPack({
    id, sessionId: id, learnerId: 'l', createdAt: new Date(NOW - daysAgo * DAY).toISOString(), state: 'ready',
    title: { fr: `Fr ${id}`, en: `Title ${id}` }, summary: `Summary ${id}`, durationSec: 240, topics: [],
    keyPhrases: LINES.map((fr) => ({ fr, frWritten: null, en: `en ${fr}` })), corrections, revisedFromPackId: null, wins: [],
  });
}
const deck = LINES.map(card);
const bank = LINES.map(exercise);
const TUNE: SoundLead = { ipa: 'ɔ̃', example: 'bonjour', cue: 'cue', measured: null, source: 'src', native: null, own: null };

function input(over: Partial<PracticeLookInput> = {}, packs: ConversationPack[] = [pack('p1')]): PracticeLookInput {
  return {
    data: { page: packs, packs, deck, bank, session: null, topics: [], unavailable: [], checks: [] },
    failed: false, cached: false, olderPage: false, hasOlder: false, access: locked, revisitAllowed: false,
    savedText: false, patterns: undefined, shadowId: 'd1', tune: null, refused: false, topic: null, query: '', now: NOW,
    ...over,
  };
}
const empty = (over: Partial<PracticeLookInput> = {}) => {
  const base = input(over, []);
  return { ...base, data: { ...base.data!, deck: [] } };
};

describe('Practice states', () => {
  test('loading is blocks, with no primary and no Cloud (P5)', () => {
    const look = practiceLook(input({ data: null }));
    assert.equal(look.screen.kind, 'loading');
    assert.equal(look.primary, null);
  });

  test('a read that did not finish says so and its retry is the filled one (P1)', () => {
    const look = practiceLook(input({ data: null, failed: true }));
    assert.equal(look.screen.kind, 'unread');
    assert.equal(look.primary?.kind, 'retryRead');
    assert.equal(look.primary?.label, 'Try again');
  });

  test('new learner: Cloud encourage, hold, cup; the start in the lead; the locked rows gone, Saved phrases in their place', () => {
    const look = practiceLook(empty());
    assert.equal(look.screen.kind, 'new');
    if (look.screen.kind !== 'new') return;
    assert.deepEqual(look.screen.cloud, { mood: 'encourage', pose: 'hold', item: 'cup' });
    assert.equal(look.primary?.kind, 'start');
    assert.equal(look.primary?.label, 'Start your first conversation');
    assert.equal(look.primaryIn, 'lead');
    assert.equal(look.screen.saved.title, 'Saved phrases');
    assert.equal(look.screen.saved.detail, 'Your first saved phrase lands here.');
    assert.equal(JSON.stringify(look).includes('Or start small'), false);
    assert.equal(JSON.stringify(look).includes('Café basics'), false);
    assert.equal(look.subtitle, 'Revisit French you’ve already met');
  });

  test('new learner whose start was refused: the retry is the one filled button, the offline door stays', () => {
    const look = practiceLook(empty({ refused: true }));
    assert.equal(look.primary?.label, 'Check again');
    assert.equal(look.primary?.waitingLabel, 'Checking');
    if (look.screen.kind !== 'new') return assert.fail('not new');
    assert.equal(look.screen.refused?.body, 'Try again, or practise a bundled line offline.');
  });

  test('first screen: the lead is Pick up where you stopped, Cloud wink walk, Continue practice placed in it', () => {
    const packs = [pack('p1')];
    const selection = packSelection({ packId: 'p1', deck, bank, packs, now: NOW })!;
    const built = buildPracticeSession(selection.targets, bank, deck, NOW);
    const first = built.state.queue[0]!;
    const answered = answerCurrent(built.state, first.kind === 'translate' ? first.fr : '').state;
    const session = toSessionRecord({ sittingId: 's.1', startedAt: NOW, origin: 'pack', packId: 'p1', exposed: false, micSuppressed: false, targets: built.targets, state: answered });
    const base = input({}, packs);
    const look = practiceLook({ ...base, data: { ...base.data!, session } });
    if (look.screen.kind !== 'library') return assert.fail('not library');
    assert.equal(look.screen.lead?.eyebrow, 'Pick up where you stopped');
    assert.equal(look.screen.lead?.line, 'Title p1, phrase two of three');
    assert.deepEqual(look.screen.lead?.cloud, { mood: 'wink', pose: 'walk' });
    assert.equal(look.primary?.label, CONTINUE_PRACTICE);
    assert.equal(look.primaryIn, 'lead');
    assert.equal(look.subtitle, 'Go back to your conversations');
  });

  test('with no sitting to pick up there is no lead and no filled button', () => {
    const look = practiceLook(input());
    if (look.screen.kind !== 'library') return assert.fail('not library');
    assert.equal(look.screen.lead, null);
    assert.equal(look.primary, null);
  });

  test('search and topic chips appear only past about five conversations, or while a search is typed', () => {
    const few = Array.from({ length: SEARCH_FROM - 1 }, (_, i) => pack(`p${i}`, i + 1));
    const many = Array.from({ length: SEARCH_FROM }, (_, i) => pack(`p${i}`, i + 1));
    const a = practiceLook(input({}, few));
    const b = practiceLook(input({}, many));
    const c = practiceLook(input({ query: 'zzz' }, few));
    assert.equal(a.screen.kind === 'library' && a.screen.search, null);
    assert.notEqual(b.screen.kind === 'library' && b.screen.search, null);
    assert.ok(c.screen.kind === 'library' && c.screen.search !== null && c.screen.none === 'No conversation on this page matches that.');
  });

  test('below the fold: the newest conversation leads with phrases as chips and three steps; older ones are compact rows', () => {
    const fix = [{ quote: 'je veux', better: 'je voudrais', betterEn: 'I would like', why: 'polite' }];
    const look = practiceLook(input({}, [pack('p1', 1, fix), pack('p2', 3)]));
    if (look.screen.kind !== 'library') return assert.fail('not library');
    const lead = look.screen.newest!;
    assert.equal(lead.title, 'Title p1');
    assert.deepEqual(lead.chips, ['un crème', 'une carafe d’eau']);
    assert.equal(lead.more, '+1 more');
    assert.deepEqual(lead.steps.map((s) => s.title), ['Understand it', 'Catch it by ear', 'Remember it']);
    assert.deepEqual(lead.stepsLock, { label: 'Core', said: 'Locked. Part of Core.' });
    assert.equal(lead.rows.map((r) => r.title).join('|'), 'Your fixes from this conversation|Talk about it again');
    assert.deepEqual(lead.rows[0]!.lock, { label: 'Core', said: 'Locked. Part of Core.' });
    assert.equal(lead.rows[1]!.lock?.said, 'Locked. Part of Max.');
    assert.equal(look.screen.older.length, 1);
    assert.equal(look.screen.older[0]!.title, 'Title p2');
    assert.equal(look.screen.week, '2 this week');
  });

  test('unlocked plans draw no lock badge', () => {
    const look = practiceLook(input({ access: open, revisitAllowed: true }));
    if (look.screen.kind !== 'library') return assert.fail('not library');
    assert.equal(look.screen.newest!.stepsLock, null);
  });

  test('the end of the page: Comes up often takes the sun with Cloud perched; the lock stays and "Free" is not said beside it', () => {
    const fix = [{ quote: 'tu', better: 'vous', betterEn: 'you', why: 'formal' }];
    const patterns = { 'tu-vous-mixing': { count: 3, lastSeen: new Date(NOW).toISOString(), example: 'tu' } };
    const look = practiceLook(input({ patterns, tune: TUNE }, [pack('p1', 1, fix)]));
    if (look.screen.kind !== 'library') return assert.fail('not library');
    const p = look.screen.pattern!;
    assert.equal(p.title, 'Tu or vous');
    assert.equal(p.lock?.said, 'Locked. Part of Core.');
    assert.equal(p.note, null);
    assert.deepEqual(p.cloud, { mood: 'curious', pose: 'perch' });
    assert.equal(p.sun, true);
    // Only one takes the sun: the tune-a-sound card shows plain beside it.
    assert.equal(look.screen.tune?.sun, false);
    // The hint keeps the app's own words, lower case (code fact, bn:121).
    assert.equal(p.hint, 'pick one for each person and keep to it');
  });

  test('unlocked, the pattern keeps its "Free, no speaking time" line', () => {
    const patterns = { 'tu-vous-mixing': { count: 3, lastSeen: new Date(NOW).toISOString(), example: 'tu' } };
    const look = practiceLook(input({ patterns, access: open }));
    if (look.screen.kind !== 'library') return assert.fail('not library');
    assert.equal(look.screen.pattern?.note, PATTERN_FREE);
  });

  test('with no pattern the tune-a-sound card may take the sun', () => {
    const look = practiceLook(input({ tune: TUNE }));
    assert.equal(look.screen.kind === 'library' && look.screen.tune?.sun, true);
  });

  test('Mix, Saved phrases and Hear, say and compare are one list', () => {
    const look = practiceLook(input({ savedText: true }));
    if (look.screen.kind !== 'library') return assert.fail('not library');
    assert.deepEqual(look.screen.list.map((r) => r.key), ['phrases', 'text', 'shadow']);
    assert.equal(look.screen.list[0]!.detail, '3 saved, 0 used in conversation');
  });

  test('cached and unread-with-data keep the old tab words in a notice, never a filled button', () => {
    const cached = practiceLook(input({ cached: true }));
    assert.equal(cached.notice?.body, 'Showing what is saved on this phone. Connect and try again to check for newer conversations.');
    assert.equal(cached.primary, null);
    const failed = practiceLook(input({ failed: true }));
    assert.equal(failed.notice?.title, 'This did not open.');
  });

  test('unavailable conversations keep their link', () => {
    const base = input();
    const look = practiceLook({ ...base, data: { ...base.data!, unavailable: [{} as never] } });
    assert.equal(look.screen.kind === 'library' && look.screen.closerLook, 'Some conversations need a closer look');
  });
});
