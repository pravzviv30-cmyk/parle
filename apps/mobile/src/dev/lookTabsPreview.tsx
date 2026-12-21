/**
 * The redesigned tabs in Mélange, for the browser pass (stage 6): each screen's
 * body with fixture state, in the asked mode.
 * `?preview=look-<area>-<state>&mode=light|dark`.
 */
import type { ReactElement } from 'react';
import { LookScope, ModeScope } from '../main/bTheme.tsx';
import { EXPLORE_LOOK_PREVIEWS } from './lookExplorePreview.tsx';
import { FRIENDS_LOOK_PREVIEWS } from './lookFriendsPreview.tsx';
import { PRACTICE_LOOK_PREVIEWS } from './lookPracticePreview.tsx';
import { PROFILE_LOOK_PREVIEWS } from './lookProfilePreview.tsx';
import { SPEAK_LOOK_PREVIEWS } from './lookSpeakPreview.tsx';
import { TODAY_LOOK_PREVIEWS } from './lookTodayPreview.tsx';
import { JOURNEY_LOOK_PREVIEWS } from './lookJourneyPreview.tsx';
import { KEEPSAKES_LOOK_PREVIEWS } from './lookKeepsakesPreview.tsx';
import { STREAK_LOOK_PREVIEWS } from './lookStreakPreview.tsx';
import { SETTINGS_LOOK_PREVIEWS } from './lookSettingsPreview.tsx';
import { ACCOUNT_LOOK_PREVIEWS } from './lookAccountPreview.tsx';
import { WALL_LOOK_PREVIEWS } from './lookWallPreview.tsx';

export const LOOK_TAB_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  ...TODAY_LOOK_PREVIEWS, ...JOURNEY_LOOK_PREVIEWS, ...EXPLORE_LOOK_PREVIEWS, ...SPEAK_LOOK_PREVIEWS, ...PRACTICE_LOOK_PREVIEWS, ...PROFILE_LOOK_PREVIEWS, ...FRIENDS_LOOK_PREVIEWS,
  // S6, Journey and keepsakes.
  ...STREAK_LOOK_PREVIEWS, ...KEEPSAKES_LOOK_PREVIEWS,
  // Stage 6 S7b.
  ...SETTINGS_LOOK_PREVIEWS, ...ACCOUNT_LOOK_PREVIEWS, ...WALL_LOOK_PREVIEWS,
};

/** The tab preview a `?preview=` key names, or null. */
export function lookTabKey(wanted: string | null | undefined): string | null {
  return wanted && Object.hasOwn(LOOK_TAB_PREVIEWS, wanted) ? wanted : null;
}

export function LookTabPreview({ preview, mode }: { preview: string; mode: 'light' | 'dark' }) {
  return <ModeScope mode={mode}><LookScope look="new">{LOOK_TAB_PREVIEWS[preview]!.render()}</LookScope></ModeScope>;
}
