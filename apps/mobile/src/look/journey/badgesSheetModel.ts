/**
 * The badges sheet in the new look (stage 6 S6, Keepsakes, "Journey · the
 * badges sheet"): what it draws from `game/progressView.ts`'s shelf and streak
 * card. No zero tiles: nothing earned says "Badges you earn show here." over
 * the next three. The streak card can read "0-day streak" in the app
 * (`progressView.ts:84`, bn:228); here a run of nought is not drawn and the
 * weekly line stands in. Pure: no React, no React Native.
 */
import type { BadgeShelfView, BadgeView, StreakSummaryView } from '../../game/progressView.ts';
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export interface BadgesSheet {
  state: 'unread' | 'ready';
  empty: string | null;
  earned: readonly BadgeView[];
  next: readonly BadgeView[];
  /** The run, or null when nothing is running (never "0-day streak") or unread. */
  streak: StreakSummaryView | null;
  cloud: { mood: CloudMood; pose: CloudPose };
}

export function badgesSheet(input: { shelf: BadgeShelfView | null; streak: StreakSummaryView | null }): BadgesSheet {
  const cloud = { mood: 'curious', pose: 'peek' } as const;
  const streak = input.streak !== null && input.streak.count > 0 ? input.streak : null;
  if (input.shelf === null) return { state: 'unread', empty: null, earned: [], next: [], streak, cloud };
  return { state: 'ready', empty: input.shelf.empty, earned: input.shelf.earned, next: input.shelf.next, streak, cloud };
}
