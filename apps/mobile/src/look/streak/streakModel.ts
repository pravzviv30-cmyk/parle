/**
 * The Streak page in the new look (stage 6 S6, Streak batch 6a): which state
 * the page is in, Cloud per state and the one filled button. Every word and
 * every day is `game/streakScreenView.ts`'s; this decides only what is drawn.
 * Pure: no React, no React Native.
 */
import type { CloudGround, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export type StreakLookState = 'loading' | 'unread' | 'none' | 'repair' | 'run';
export type StreakCloud = { mood: CloudMood; pose: CloudPose; ground: CloudGround } | null;

export interface StreakLook {
  state: StreakLookState;
  /** In the sun band (a run, no run), on the white repair card, or on the page (could not read). */
  cloud: StreakCloud;
  /** Below the fold, peeking over the calendar card. */
  foldCloud: StreakCloud;
  /** The one filled button (P4): retry on a failure (P1), start with no run; none otherwise. */
  primary: 'retry' | 'start' | null;
}

export function streakLook(input: { read: 'loading' | 'unread' | 'ready'; running: boolean; repair: boolean }): StreakLook {
  if (input.read === 'loading') return { state: 'loading', cloud: null, foldCloud: null, primary: null };
  if (input.read === 'unread') return { state: 'unread', cloud: { mood: 'oops', pose: 'sit', ground: 'ground' }, foldCloud: null, primary: 'retry' };
  const foldCloud: StreakCloud = { mood: 'calm', pose: 'peek', ground: 'surface' };
  if (input.repair) return { state: 'repair', cloud: { mood: 'encourage', pose: 'sit', ground: 'surface' }, foldCloud, primary: null };
  if (!input.running) return { state: 'none', cloud: { mood: 'wave', pose: 'stand', ground: 'sun' }, foldCloud, primary: 'start' };
  return { state: 'run', cloud: { mood: 'proud', pose: 'sit', ground: 'sun' }, foldCloud, primary: null };
}
