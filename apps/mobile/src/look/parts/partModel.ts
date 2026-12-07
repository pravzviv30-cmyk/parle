/**
 * What the moving parts do, as a pure model (stage 6, S2). Every moving part
 * (the toast, the sheet, the tab press) has a still path: with Reduce Motion on
 * nothing travels, fades over time or springs (R15, audit L4). The toast still
 * leaves by itself after the same hold, because it has no button.
 *
 * Takes its durations from the app's motion vocabulary (motion/tokens.ts) and imports nothing else, so it is tested without React Native.
 */
import { DUR } from '../../motion/tokens.ts';

export type MovingPart = 'toast' | 'sheet' | 'tab';
export type PartMotion = { readonly durationMs: number; readonly travel: number; readonly spring: boolean };

const MOTION: { readonly [P in MovingPart]: PartMotion } = {
  toast: { durationMs: DUR.base, travel: 16, spring: false },
  sheet: { durationMs: DUR.settle, travel: 48, spring: false },
  tab: { durationMs: DUR.fast, travel: 0, spring: true },
};
const STILL: PartMotion = { durationMs: 0, travel: 0, spring: false };

export function partMotion(part: MovingPart, reduced: boolean): PartMotion {
  return reduced ? STILL : MOTION[part];
}

/** How long the toast stays before it leaves by itself, with or without motion. */
export const TOAST_HOLD_MS = 2800;
/** The toast sits this far above a pinned footer, so it never covers the footer's button (bn:274). */
export const TOAST_ABOVE_FOOTER = 176;

/** The one filled button a page or sheet holds (P4, R5). The page frame takes it; a view never draws one. */
export type PrimaryAction = {
  readonly label: string;
  readonly onPress: () => void;
  /** A real wait: the button turns to the waiting colours and cannot be pressed. */
  readonly waiting?: boolean;
  readonly waitingLabel?: string;
};
