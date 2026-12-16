/**
 * The four takeovers and the phrase toast in the new look (stage 6 S6, Streak
 * batch 6a and Sheets 8a): Cloud per moment, the sun ground (P7) and the still
 * path under Reduce Motion. The words are `celebrate/cardView.ts`'s and the
 * order is the queue's (`TAKEOVER_ORDER`). Pure: no React, no React Native.
 */
import type { TakeoverType } from '../../celebrate/events.ts';
import type { CloudItem, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export interface TakeoverLook {
  cloud: { mood: CloudMood; pose: CloudPose; item?: CloudItem };
  ground: 'sun';
  /** The badge keeps its medal; Cloud perches on its card. */
  medal: boolean;
  /** Reduce Motion draws the card still, at once. */
  entrance: 'fade' | 'none';
}

const CLOUD: Readonly<Record<Exclude<TakeoverType, 'purchase-confirmed'>, TakeoverLook['cloud']>> = {
  'streak-extended': { mood: 'cheer', pose: 'jump' },
  'streak-milestone': { mood: 'wow', pose: 'stand' },
  'level-up': { mood: 'proud', pose: 'hold', item: 'card' },
  'badge-earned': { mood: 'wink', pose: 'perch' },
};

/** The new look of a takeover, or null where the old drawing stays (the purchase card is not one of the four). */
export function takeoverLook(type: TakeoverType, reduced: boolean): TakeoverLook | null {
  if (type === 'purchase-confirmed') return null;
  return { cloud: CLOUD[type], ground: 'sun', medal: type === 'badge-earned', entrance: reduced ? 'none' : 'fade' };
}

/** Cloud in the toast's pill, which sits above a pinned footer (TOAST_ABOVE_FOOTER). */
export const TOAST_LOOK = { mood: 'wink', pose: 'sit', size: 40, overFooter: true } as const;
