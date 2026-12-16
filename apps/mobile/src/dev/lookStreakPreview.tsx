/**
 * The Streak page, the four takeovers and the phrase toast in the new look,
 * for the browser pass (stage 6 S6): keys `look-streak-<state>`,
 * `look-takeover-<kind>` and `look-toast-saved`. Fixture data folded by the
 * game layer's own rules (`todayPreviewFixtures.ts`), no reads, no navigation.
 * Sample values are formats (P9).
 */
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { celebrationKey, type CelebrationEvent } from '../celebrate/events.ts';
import type { TakeoverCard } from '../celebrate/queue.ts';
import { monthOf, streakScreenView } from '../game/streakScreenView.ts';
import type { StreakLookData } from '../game/useStreakLookData.ts';
import { gameViewFrom } from '../game/view.ts';
import { TakeoverBody } from '../look/celebrate/LookTakeover.tsx';
import { ToastPill } from '../look/celebrate/LookToast.tsx';
import { StreakBody } from '../look/streak/StreakView.tsx';
import { Page } from '../look/parts/Page.tsx';
import { todayPreviewFacts } from './todayPreviewFixtures.ts';

const noop = () => {};
const DAY = '2026-10-07';
const runView = gameViewFrom(todayPreviewFacts(false), DAY);
const noneView = gameViewFrom({ ...todayPreviewFacts(false), activity: [], practiceDays: [] }, DAY);
const screenOf = (view: typeof runView) => streakScreenView(view, monthOf(view.today));

const data = (over: Partial<StreakLookData>): StreakLookData => ({
  read: 'ready', screen: screenOf(runView), week: 'You spoke French on three days this week.', nudge: null,
  start: 'Start Le premier café', missionsFailed: false, checking: false, heldBack: false,
  actions: { back: noop, retry: noop, startFirst: noop, retryScenes: noop, openPlans: noop, month: noop },
  ...over,
} as StreakLookData);

const repair = { ...screenOf(runView), repair: { title: 'Pick up your 12-day streak', line: 'Finish two practices within two days and it comes back.', progress: '1 of 2 practices done', done: 1, needed: 2 } };

const AT = new Date(2026, 9, 7, 9).getTime();
const event = {
  extended: { type: 'streak-extended', key: celebrationKey.streak(DAY), origin: 'account', at: AT, data: { day: DAY, current: 3, lifetimeDays: 9 } },
  milestone: { type: 'streak-milestone', key: celebrationKey.milestone(7, '2026-10-01'), origin: 'account', at: AT, data: { day: DAY, current: 7, lifetimeDays: 12, milestone: 7, runStart: '2026-10-01' } },
  level: { type: 'level-up', key: celebrationKey.level(3), origin: 'account', at: AT, data: { before: 2, level: 3 } },
  badge: { type: 'badge-earned', key: celebrationKey.badge('streak-7'), origin: 'account', at: AT, data: { id: 'streak-7' } },
} as const satisfies Record<string, CelebrationEvent>;
const card = (e: CelebrationEvent): TakeoverCard => ({ id: e.key, type: e.type as TakeoverCard['type'], shows: [e], also: [], covers: [e] });
const takeover = (e: CelebrationEvent) => () => <TakeoverBody card={card(e)} onContinue={noop} />;

type Preview = { label: string; render: () => ReactElement };
export const STREAK_LOOK_PREVIEWS: Readonly<Record<string, Preview>> = {
  'look-streak-run': { label: 'Streak (new look), a run', render: () => <StreakBody data={data({})} /> },
  'look-streak-none': { label: 'Streak (new look), no run yet', render: () => <StreakBody data={data({ screen: screenOf(noneView), week: 'No French yet this week. Your first day lands here.' })} /> },
  'look-streak-scenes-failed': { label: 'Streak (new look), no run yet, scenes could not be read', render: () => <StreakBody data={data({ screen: screenOf(noneView), week: 'No French yet this week. Your first day lands here.', start: null, missionsFailed: true })} /> },
  'look-streak-repair': { label: 'Streak (new look), a repair under way', render: () => <StreakBody data={data({ screen: repair })} /> },
  'look-streak-unread': { label: 'Streak (new look), could not be read', render: () => <StreakBody data={data({ read: 'unread', screen: null })} /> },
  'look-streak-loading': { label: 'Streak (new look), loading', render: () => <StreakBody data={data({ read: 'loading', screen: null })} /> },
  'look-takeover-today': { label: 'Takeover (new look), you practised today', render: takeover(event.extended) },
  'look-takeover-week': { label: 'Takeover (new look), a whole week', render: takeover(event.milestone) },
  'look-takeover-level': { label: 'Takeover (new look), a new XP level', render: takeover(event.level) },
  'look-takeover-badge': { label: 'Takeover (new look), a badge', render: takeover(event.badge) },
  'look-toast-saved': { label: 'Toast (new look), a phrase saved, above a pinned footer', render: () => <Page primary={{ label: 'Practise this phrase', onPress: noop }} overlay={<ToastPill onDone={noop} />}><View /></Page> },
};
