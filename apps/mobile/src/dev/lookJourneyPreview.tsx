/**
 * The new look's Journey states for the browser pass (stage 6 S3), keys
 * `look-journey-<state>`. Fixture data in the hook's shape, no reads, no
 * navigation, no badges sheet. Sample values are formats (P9).
 */
import type { ReactElement } from 'react';
import { collectionTiles, stagesFrom } from '../journey/journeyView.ts';
import { JourneyBody, type JourneyBodyData } from '../look/journey/JourneyView.tsx';

const noop = () => {};
const lock = (key: string, teaser: string) => ({ key, locked: true, teaser, feature: 'fullJourney', plan: 'Core' });

const base = {
  read: 'ready', empty: false, badges: false, hasWeek: true, checking: false, heldBack: false, initial: 'M',
  band: { eyebrow: 'Starter stage', level: { title: 'XP level 2', xp: '130 XP, 95 to the next', fraction: 0.58, barLabel: 'XP level 2, 130 XP, 95 to the next' },
    stats: [{ key: 'days', value: '3', label: 'days in a row' }, { key: 'minutes', value: '42', label: 'min practised' }, { key: 'phrases', value: '8', label: 'phrases saved' }] },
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
  ], locked: false, teaser: null, feature: 'fullJourney' },
  thenNow: { missionId: 'a', scene: 'Le premier café', first: { label: 'First, 12 Oct', help: 'Choices' }, best: { label: 'Best, 14 Oct', help: 'On your own' }, hint: null, locked: false, teaser: null, feature: 'thenAndNow', route: { screen: 'ThenNow' } },
  sounds: { rows: [{ key: '/y/', ipa: '/y/', example: 'tu', line: 'One sound is ready to revisit', tile: 'peach' }], practise: { screen: 'SoundJourney' }, locked: false, teaser: null, feature: 'sounds' },
} as unknown as JourneyBodyData;

const draw = (data: JourneyBodyData) => () => <JourneyBody data={data} sheet={false} />;

export const JOURNEY_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-journey-free': { label: 'Journey (new look), first screen on Free', render: draw(base) },
  'look-journey-core': { label: 'Journey (new look), the sections open on Core', render: draw(core) },
  'look-journey-new': { label: 'Journey (new look), new learner', render: draw({ ...base, empty: true }) },
  'look-journey-loading': { label: 'Journey (new look), loading (undrawn)', render: draw({ ...base, read: 'loading' }) },
  'look-journey-unread': { label: 'Journey (new look), could not load (undrawn)', render: draw({ ...base, read: 'unread' }) },
  'look-journey-offline': { label: 'Journey (new look), new learner, tutor unreachable (undrawn)', render: draw({ ...base, empty: true, heldBack: true }) },
};
