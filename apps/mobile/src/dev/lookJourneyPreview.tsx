/**
 * The new look's Journey states for the browser pass (stage 6 S3), keys
 * `look-journey-<state>`. Fixture data in the hook's shape, no reads, no
 * navigation, no badges sheet. Sample values are formats (P9).
 */
import type { ReactElement } from 'react';
import { collectionTiles, stagesFrom } from '../journey/journeyView.ts';
import { JourneyBody, type JourneyBodyData } from '../look/journey/JourneyView.tsx';
import { BadgesSheetView } from '../look/journey/BadgesSheet.tsx';
import { badgesSheet } from '../look/journey/badgesSheetModel.ts';
import { Sheet } from '../look/parts/Sheet.tsx';

const noop = () => {};
const lock = (key: string, teaser: string) => ({ key, locked: true, teaser, feature: 'fullJourney', plan: 'Core' });

const base = {
  read: 'ready', empty: false, badges: false, weekLine: 'You spoke French on three days this week.', placeOf: (id: string) => ({ a: 'cafe', b: 'cafe', c: 'street' } as Record<string, string>)[id], hasWeek: true, checking: false, heldBack: false, initial: 'M',
  band: { eyebrow: 'Starter stage', level: { title: 'XP level 2', xp: '130 XP, 95 to the next', fraction: 0.58, barLabel: 'XP level 2, 130 XP, 95 to the next' },
    stats: [{ key: 'days', value: '3', label: 'day streak' }, { key: 'minutes', value: '42', label: 'min practised' }, { key: 'phrases', value: '8', label: 'phrases saved' }] },
  stages: stagesFrom([]),
  sections: [lock('canDo', 'See which abilities you’ve earned, and what each one needs'), lock('thenNow', 'See your first try next to your best'), { ...lock('sounds', 'See which sounds your checks named'), feature: 'sounds' }],
  canDo: { rows: [], locked: true, teaser: null, feature: 'fullJourney' },
  thenNow: null, sounds: null, progress: null, week: null,
  yourFrench: { heading: 'Your French', phrases: null, sounds: null, scenes: null, open: [], forward: null },
  tiles: collectionTiles({ postcards: 0, badges: 2 }),
  rows: [{ id: 'phrases', kind: 'phrases', title: 'Your phrases', detail: '8 phrases kept' }, { id: 'conversations', kind: 'conversations', title: 'Your conversations', detail: '2 conversations kept' }],
  start: { title: 'Your journey starts with one conversation', body: 'Abilities, then and now, and your phrases collect here as you talk.', start: 'Start Le premier café', missionId: 'mission:cafe', picked: null },
  actions: { go: noop, startFirst: noop, openLedger: noop, retry: noop, openLock: noop, openWeek: noop, openProfile: noop, openBadges: noop, closeBadges: noop },
} as unknown as JourneyBodyData;

const core = {
  ...base,
  sections: [{ key: 'canDo', locked: false, teaser: null, feature: 'fullJourney', plan: 'Core' }, { key: 'thenNow', locked: false, teaser: null, feature: 'thenAndNow', plan: 'Core' }, { key: 'sounds', locked: false, teaser: null, feature: 'sounds', plan: 'Core' }],
  canDo: { rows: [
    { missionId: 'a', title: 'Order a coffee at the counter', mark: 'earned', line: [{ text: 'Earned yesterday, without help' }], accessibilityLabel: '' },
    { missionId: 'b', title: 'Order food and drink, then pay', mark: 'helped', line: [{ text: 'So far, with help. Finish Au café du coin on your own to earn it.' }], accessibilityLabel: '' },
    { missionId: 'c', title: 'Ask the way and follow it', mark: 'earned', line: [{ text: 'Earned on 14 Oct, without help' }], accessibilityLabel: '' },
  ], locked: false, teaser: null, feature: 'fullJourney' },
  thenNow: { missionId: 'a', scene: 'Le premier café', first: { label: 'First, 12 Oct', help: 'Choices' }, best: { label: 'Best, 14 Oct', help: 'On your own' }, hint: null, locked: false, teaser: null, feature: 'thenAndNow', route: { screen: 'ThenNow' } },
  sounds: { rows: [{ key: '/y/', ipa: '/y/', example: 'tu', line: 'One sound is ready to revisit', tile: 'peach' }], practise: { screen: 'SoundJourney' }, locked: false, teaser: null, feature: 'sounds' },
} as unknown as JourneyBodyData;

const draw = (data: JourneyBodyData) => () => <JourneyBody data={data} sheet={false} />;

// The badges sheet over Journey (S6): nothing earned yet, and two earned with a run. Sample values are formats (P9).
const badge = (id: string, title: string, line: string, when: string | null, medal: 'next' | 'sun' | 'mint') => ({ id, title, line, when, medal, label: `${title}. ${line}` });
const next = [badge('streak-7', 'One week', 'Reach a 7-day streak', null, 'next'), badge('first-conversation', 'First conversation', 'Finish a conversation', null, 'next'), badge('level-10', 'XP level 10', 'Reach XP level 10', null, 'next')];
const run = { count: 3, lit: true, words: '3-day streak', longest: 'Longest: 5 days', week: [], label: '3-day streak. Opens your streak.' };
const drawSheet = (shelf: Parameters<typeof badgesSheet>[0]) => () => <>
  <JourneyBody data={core} sheet={false} />
  <Sheet open onClose={noop} title="Badges"><BadgesSheetView sheet={badgesSheet(shelf)} weekLine="You spoke French on three days this week." openStreak={noop} /></Sheet>
</>;

export const JOURNEY_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-journey-free': { label: 'Journey (new look), first screen on Free', render: draw(base) },
  'look-journey-core': { label: 'Journey (new look), the sections open on Core', render: draw(core) },
  'look-journey-new': { label: 'Journey (new look), new learner', render: draw({ ...base, empty: true }) },
  'look-journey-loading': { label: 'Journey (new look), loading (undrawn)', render: draw({ ...base, read: 'loading' }) },
  'look-journey-unread': { label: 'Journey (new look), could not load (undrawn)', render: draw({ ...base, read: 'unread' }) },
  'look-journey-fresh-week': { label: 'Journey (new look), Monday, a fresh week (S6)', render: draw({ ...core, weekLine: 'No French yet this week. Your first day lands here.' } as JourneyBodyData) },
  'look-journey-badges-none': { label: 'Journey (new look), the badges sheet, nothing earned yet, no run (S6)', render: drawSheet({ shelf: { heading: 'Badges', nextHeading: 'Next up', empty: 'Badges you earn show here.', earned: [], next }, streak: { ...run, count: 0, lit: false, words: '0-day streak' } }) },
  'look-journey-badges-earned': { label: 'Journey (new look), the badges sheet, two earned (S6)', render: drawSheet({ shelf: { heading: 'Badges', nextHeading: 'Next up', empty: null, earned: [badge('first-conversation', 'First conversation', 'You finished your first conversation.', 'Earned 3 October 2026', 'sun'), badge('scene-own', 'On your own', 'You finished a scene on your own.', 'Earned 5 October 2026', 'mint')], next: next.filter((b) => b.id !== 'first-conversation') }, streak: run }) },
  'look-journey-offline': { label: 'Journey (new look), new learner, tutor unreachable (undrawn)', render: draw({ ...base, empty: true, heldBack: true }) },
};
