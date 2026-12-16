/**
 * Practice in the new look on fixed states (stage 6, S3), for the browser pass
 * in four looks. Each renders PracticeBody with fixture state and no-op
 * actions: no network, no navigation. Phrases and titles are board formats (P9).
 */
import type { ReactElement } from 'react';
import { PracticeBody, type PracticeActions, type PracticeExtras } from '../look/practice/PracticeView.tsx';
import { CONTINUE_PRACTICE, type Lock, HEAR_SAY, type PracticeLook, type Row } from '../look/practice/practiceModel.ts';
import { EMPTY, EMPTY_SUBTITLE, PRACTICE_SUBTITLE } from '../practice/practiceTabView.ts';
import { SOUND_LEAD } from '../practice/soundLead.ts';

const core: Lock = { label: 'Core', said: 'Locked. Part of Core.' };
const max: Lock = { label: 'Max', said: 'Locked. Part of Max.' };
const noop = () => {};
const actions: PracticeActions = { tap: noop, primary: noop, retry: noop, older: noop, newest: noop, setTopic: noop, setQuery: noop, hear: noop, soundCheck: noop, profile: noop };
const extras: PracticeExtras = { checking: false, loading: false, playing: null, query: '', initial: 'M' };
const go = { kind: 'go', route: { screen: 'Phrasebook' } } as const;
const saved = (detail: string): Row => ({ key: 'phrases', title: 'Saved phrases', detail, lock: null, tap: go });
const shadow: Row = { key: 'shadow', ...HEAR_SAY, lock: null, tap: { kind: 'shadow', id: 'd1' } };

const library = (over: Partial<Extract<PracticeLook['screen'], { kind: 'library' }>> = {}): PracticeLook['screen'] => ({
  kind: 'library', lead: null, search: null, none: null, heading: 'Your conversations', week: '2 this week', olderNote: null,
  newest: {
    title: 'Le premier café', meta: 'Yesterday, 4 min spoken', state: null, revisited: [], chips: ['un crème', 'une carafe d’eau'], more: '+1 more',
    stepsLabel: 'Practise this conversation', stepsLock: core,
    steps: [
      { key: 'understand', title: 'Understand it', detail: 'Match each phrase to its meaning', tap: go },
      { key: 'listen', title: 'Catch it by ear', detail: 'Hear a phrase and choose what it means', tap: go },
      { key: 'remember', title: 'Remember it', detail: 'Say the phrases yourself, with less help each time', tap: go },
    ],
    rows: [
      { key: 'fixes', title: 'Your fixes from this conversation', detail: 'Try each one first, then compare', lock: core, tap: go },
      { key: 'revisit', title: 'Talk about it again', detail: 'Uses live minutes. Included in Max.', lock: max, tap: go },
    ],
  },
  older: [{ key: 'p2', title: 'Bonjour, Émilie', detail: '3 days ago, 2 min spoken', action: 'Practise it', lock: null, tap: go }],
  closerLook: null, olderLink: 'Older conversations', newestLink: null, pattern: null,
  list: [{ key: 'mix', title: 'Mix your conversations', detail: '6 phrases due from different talks', lock: core, tap: go }, saved('8 saved, 3 used in conversation'), shadow],
  tune: null, ...over,
});
const page = (state: PracticeLook, more: Partial<PracticeExtras> = {}) => () => <PracticeBody state={state} extras={{ ...extras, ...more }} actions={actions} />;
const base = { subtitle: PRACTICE_SUBTITLE, notice: null, primary: null, primaryIn: 'footer' as const };
const newLearner = (refused: boolean): PracticeLook => ({
  subtitle: EMPTY_SUBTITLE, notice: null, primaryIn: 'lead',
  primary: { kind: 'start', label: refused ? 'Check again' : EMPTY.start, waitingLabel: 'Checking' },
  screen: { kind: 'new', cloud: { mood: 'encourage', pose: 'hold', item: 'cup' }, title: EMPTY.title, body: EMPTY.body,
    saved: saved('Your first saved phrase lands here.'), refused: refused ? { body: 'Try again, or practise a bundled line offline.', offline: shadow } : null },
});
const pattern = { eyebrow: 'Comes up often', title: 'Tu or vous', hint: 'pick one for each person and keep to it', practise: 'Practise this',
  practiseTap: go, cardTap: go, lock: core, note: null, sun: true as const, cloud: { mood: 'curious' as const, pose: 'perch' as const } };
const tune = { ipa: 'ʁ', example: 'bonjour', cue: 'Lips rounded, tongue back.', measured: null, source: SOUND_LEAD.fromLesson, native: null, own: null };

export const PRACTICE_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-practice-new-learner': { label: 'Practice, new learner', render: page(newLearner(false)) },
  'look-practice-first-screen': { label: 'Practice, first screen', render: page({ ...base, primaryIn: 'lead', primary: { kind: 'resume', label: CONTINUE_PRACTICE },
    screen: library({ lead: { eyebrow: 'Pick up where you stopped', line: 'Le premier café, phrase two of five', cloud: { mood: 'wink', pose: 'walk' } } }) }) },
  'look-practice-below-fold': { label: 'Practice, below the fold', render: page({ ...base, screen: library() }) },
  'look-practice-end': { label: 'Practice, the end of the page', render: page({ ...base, screen: library({ newest: null, older: [], olderLink: null, pattern, tune: { lead: tune, sun: false } }) }) },
  'look-practice-loading': { label: 'Practice, loading', render: page({ ...base, screen: { kind: 'loading' } }) },
  'look-practice-unread': { label: 'Practice, this did not open', render: page({ ...base, primary: { kind: 'retryRead', label: 'Try again' },
    screen: { kind: 'unread', title: 'This did not open.', body: 'Your conversations are safe on your account, and the tutor is unaffected.' } }) },
  'look-practice-cached': { label: 'Practice, cached', render: page({ ...base, notice: { title: null, body: 'Showing what is saved on this phone. Connect and try again to check for newer conversations.', action: 'Try again' }, screen: library() }) },
  'look-practice-refused': { label: 'Practice, tutor refused', render: page(newLearner(true)) },
  'look-practice-tune-sound': { label: 'Practice, a sound to try', render: page({ ...base, screen: library({ newest: null, older: [], olderLink: null, tune: { lead: tune, sun: true } }) }) },
  'look-practice-closer-look': { label: 'Practice, some need a closer look', render: page({ ...base, screen: library({ closerLook: 'Some conversations need a closer look' }) }) },
  'look-practice-search-none': { label: 'Practice, no search match', render: page({ ...base, screen: library({ newest: null, older: [], week: '6 this week',
    search: { placeholder: 'Search your conversations', chips: [{ key: null, label: 'All' }, { key: 'food', label: 'Cafés' }], chosen: null }, none: 'No conversation on this page matches that.' }) }, { query: 'gare' }) },
};
