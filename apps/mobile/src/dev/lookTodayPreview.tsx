/**
 * The new look's Today states for the browser pass (stage 6 S3), keys
 * `look-today-<state>`. Fixture facts through the real `todayScreen`, no
 * network, no navigation. Sample values are formats (P9).
 */
import type { ReactElement } from 'react';
import { TodayBody } from '../look/today/TodayView.tsx';
import { todayScreen, type TodayInput } from '../look/today/todayModel.ts';

const base: TodayInput = {
  read: 'ready', lead: 'scene',
  scene: { label: null, title: 'Au café', titleLang: 'fr', line: 'About 3 minutes, scene 2 of 3' },
  start: { label: 'Start speaking', alt: 'Type instead', held: null },
  fix: null, offline: { notice: 'You’re offline. Here’s something you can do without a connection.', checking: false },
  free: { when: 'Thursday at 9:00 am', message: '' }, held: null,
  streak: { lifetimeDays: 5, current: 3, practisedToday: false },
  goal: { minutes: 6, target: 10, met: false },
  week: [true, true, true, true, true, false, false], todayIndex: 4, savedToday: 3,
  review: { title: 'Review 3 phrases', phrases: ['un crème', 'une carafe d’eau', 'sur place ou à emporter'] },
  phrase: { fr: 'Je voudrais un café, s’il vous plaît.' }, cafe: true,
  loop: { warmup: true, spoke: false, lockedIn: false, ready: true },
};
const draw = (patch: Partial<TodayInput>) => () => <TodayBody screen={todayScreen({ ...base, ...patch })} greeting="Bonjour, Maya" initial="M" onAction={() => {}} onProfile={() => {}} />;

export const TODAY_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-today-day': { label: 'Today (new look), a normal day', render: draw({}) },
  'look-today-first-day': { label: 'Today (new look), first day', render: draw({ streak: { lifetimeDays: 0, current: 0, practisedToday: false }, goal: { minutes: 0, target: 10, met: false }, week: [false, false, false, false, false, false, false], scene: { ...base.scene!, line: 'About 3 minutes, scene 1 of 3' } }) },
  'look-today-gap': { label: 'Today (new look), back after a gap', render: draw({ streak: { lifetimeDays: 5, current: 0, practisedToday: false } }) },
  'look-today-resume': { label: 'Today (new look), back after a gap, resuming', render: draw({ streak: { lifetimeDays: 5, current: 0, practisedToday: false }, scene: { label: 'Pick up where you left off', title: 'Au café', titleLang: 'fr', line: 'About 3 minutes' } }) },
  'look-today-spoke': { label: 'Today (new look), spoke today, Lock it in next (S3b)', render: draw({ loop: { warmup: true, spoke: true, lockedIn: false, ready: true } }) },
  'look-today-looped': { label: 'Today (new look), the loop done, goal not met (S3b)', render: draw({ loop: { warmup: true, spoke: true, lockedIn: true, ready: true } }) },
  'look-today-fresh-week': { label: 'Today (new look), Monday, a fresh week (S3b)', render: draw({ week: [false, false, false, false, false, false, false], todayIndex: 0 }) },
  'look-today-done': { label: 'Today (new look), done by day', render: draw({ goal: { minutes: 6, target: 6, met: true }, streak: { lifetimeDays: 5, current: 3, practisedToday: true } }) },
  'look-today-loading': { label: 'Today (new look), loading', render: draw({ read: 'loading' }) },
  'look-today-failed': { label: 'Today (new look), could not load', render: draw({ read: 'failed' }) },
  'look-today-offline': { label: 'Today (new look), offline', render: draw({ lead: 'local' }) },
  'look-today-free-used': { label: 'Today (new look), free time used', render: draw({ lead: 'plans' }) },
  'look-today-held': { label: 'Today (new look), paid time used (undrawn)', render: draw({ lead: 'outOfTime', cafe: false, held: { title: 'You’ve used this month’s speaking time', message: 'Fresh minutes on 27 October. Until then, practise offline.', plans: false } }) },
  'look-today-explore': { label: 'Today (new look), no next scene (undrawn)', render: draw({ lead: 'explore', scene: null }) },
  'look-today-fix': { label: 'Today (new look), one fix (undrawn)', render: draw({ lead: 'fix', fix: { title: 'I would like a coffee, please.', line: 'One fix: how would you say this in French? Émilie’s version shows after you try.', action: 'Say it better, then compare' } }) },
};
