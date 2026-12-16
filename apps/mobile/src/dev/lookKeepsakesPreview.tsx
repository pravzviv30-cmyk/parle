/**
 * The new look's keepsake states for the browser pass (stage 6 S6), keys
 * `look-postcards-<state>`, `look-week-<state>`, `look-goal-<state>` and
 * `look-thennow-<state>`. Fixture data in each container's shape, no reads,
 * no navigation. Sample values are formats (P9).
 */
import type { ReactElement } from 'react';
import { MISSIONS, type ConversationPack } from '@luvani/core';
import { TRY_AGAIN_FOR_BEST } from '../journey/journeyView.ts';
import { postcardIllustration } from '../recap/postcardArt.ts';
import { PREVIEW_COPY } from '../missions/preview.ts';
import type { GoalStepLookData } from '../goals/useGoalStepLookData.ts';
import type { ThenNowLookData } from '../journey/useThenNowLookData.ts';
import type { PostcardsLookData } from '../progress/usePostcardsLookData.ts';
import type { WeekLookData } from '../progress/useWeekLookData.ts';
import { GoalStepBody } from '../look/keepsakes/GoalStepView.tsx';
import { PostcardsBody } from '../look/keepsakes/PostcardsView.tsx';
import { ThenNowBody } from '../look/keepsakes/ThenNowView.tsx';
import { WeekBody } from '../look/keepsakes/WeekView.tsx';
import { QuietButton } from '../look/parts/Buttons.tsx';

const noop = () => {};
const DAY = 86_400_000;

const postcards: PostcardsLookData = {
  read: 'ready',
  cards: [
    { id: 'cafe', title: 'Order a coffee at the counter', line: 'You ordered a coffee on your own.', at: 2 * DAY, art: postcardIllustration(MISSIONS[0]!.id) },
    { id: 'bakery', title: 'Buy bread at the bakery', line: 'You bought bread on your own.', at: DAY, art: postcardIllustration(MISSIONS[1]!.id) },
  ],
  actions: { back: noop, retry: noop, choose: noop, details: noop },
} as unknown as PostcardsLookData;

const week: WeekLookData = {
  read: 'ready', story: true, page: 0,
  sentences: ['You spoke French on 3 days.', 'You kept 4 new phrases.'],
  next: 'Next time, try Au café du coin.',
  actions: { back: noop, retry: noop, choose: noop, setPage: noop },
};

const mission = MISSIONS[0]!;
const pack = { id: 'pack-1', title: { en: 'Le premier café' } } as unknown as ConversationPack;
const goal: GoalStepLookData = {
  goal: 'Order in a café in Lyon', suggestion: { mission, line: 'This matches your goal: Order a coffee at the counter' },
  read: 'loaded', reporting: null, refused: null,
  trail: [{ stepId: 's1', at: 3 * DAY, task: 'mission:cafe', pack, practice: 'practised', usedOutside: false }],
  actions: { back: noop, start: noop, retry: noop, openMemory: noop, openConversation: noop, report: noop },
};

const row = (id: string, scene: string, status: string, first: string | null, best: string | null) => ({
  missionId: id, scene, status, note: null,
  first: first ? { label: 'First, 12 Oct', help: first, bar: 'lavender' } : null,
  best: best ? { label: 'Best, 14 Oct', help: best, bar: 'mint' } : null,
  tile: { ground: 'butter', icon: { name: 'icon-cafe', width: 28, height: 26 } },
  hint: first && !best ? TRY_AGAIN_FOR_BEST : null,
  route: first ? { screen: 'ScenePreview', params: { missionId: id } } : null,
  accessibilityLabel: `${scene}. ${status}`,
});
const thenNow = {
  read: 'ready', locked: false, plan: 'Core',
  rows: [row('a', 'Le premier café', 'Ability earned', 'The line given', 'On your own'), row('b', 'À la boulangerie', 'Tried once', 'Choices', null), row('c', 'Au marché', 'Not tried yet', null, null)],
  actions: { back: noop, retry: noop, openScene: noop, openLock: noop },
} as unknown as ThenNowLookData;

const example = <QuietButton onQuiet label={PREVIEW_COPY.open} onPress={noop} />;
type Preview = { label: string; render: () => ReactElement };
const p = (label: string, render: () => ReactElement): Preview => ({ label, render });

export const KEEPSAKES_LOOK_PREVIEWS: Readonly<Record<string, Preview>> = {
  'look-postcards-none': p('Postcards (new look), none yet', () => <PostcardsBody data={{ ...postcards, cards: [] }} />),
  'look-postcards-earned': p('Postcards (new look), two earned', () => <PostcardsBody data={postcards} />),
  'look-postcards-failed': p('Postcards (new look), could not be read', () => <PostcardsBody data={{ ...postcards, read: 'failed' }} />),
  'look-postcards-loading': p('Postcards (new look), loading', () => <PostcardsBody data={{ ...postcards, read: 'loading' }} />),
  'look-week-first': p('Your week (new look), first page', () => <WeekBody data={week} />),
  'look-week-second': p('Your week (new look), second page', () => <WeekBody data={{ ...week, page: 1 }} />),
  'look-week-nothing': p('Your week (new look), nothing yet', () => <WeekBody data={{ ...week, story: false }} />),
  'look-week-loading': p('Your week (new look), loading', () => <WeekBody data={{ ...week, read: 'loading' }} />),
  'look-week-failed': p('Your week (new look), could not be read', () => <WeekBody data={{ ...week, read: 'failed' }} />),
  'look-goal-ready': p('Goal step (new look), one thing to try', () => <GoalStepBody data={goal} example={example} />),
  'look-goal-unread': p('Goal step (new look), activity not read', () => <GoalStepBody data={{ ...goal, read: 'unread' }} example={example} />),
  'look-goal-loading': p('Goal step (new look), loading', () => <GoalStepBody data={{ ...goal, read: 'loading' }} example={example} />),
  'look-goal-empty': p('Goal step (new look), nothing opened yet (undrawn)', () => <GoalStepBody data={{ ...goal, trail: [] }} example={example} />),
  'look-goal-used': p('Goal step (new look), used outside the app (undrawn)', () => <GoalStepBody data={{ ...goal, trail: [{ ...goal.trail[0]!, usedOutside: true }] }} example={example} />),
  'look-goal-gone': p('Goal step (new look), the goal is gone (undrawn)', () => <GoalStepBody data={{ ...goal, goal: null }} example={example} />),
  'look-thennow-rows': p('Then and now (new look), the scenes', () => <ThenNowBody data={thenNow} />),
  'look-thennow-locked': p('Then and now (new look), locked on Free', () => <ThenNowBody data={{ ...thenNow, locked: true }} />),
  'look-thennow-loading': p('Then and now (new look), loading', () => <ThenNowBody data={{ ...thenNow, read: 'loading' }} />),
  'look-thennow-failed': p('Then and now (new look), could not be read', () => <ThenNowBody data={{ ...thenNow, read: 'failed' }} />),
};
