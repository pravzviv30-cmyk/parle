/**
 * What the parts do and wear, as a pure model (stage 6, S2; Mélange, MF). Every moving part
 * (the toast, the sheet, the tab press) has a still path: with Reduce Motion on
 * nothing travels, fades over time or springs (R15, audit L4). The toast still
 * leaves by itself after the same hold, because it has no button.
 *
 * Holo's shapes take their colours here (melange-plan.md "part shapes go in
 * partModel"; audit H3), so partModel.test.ts can measure every pill, chip,
 * option and lead card on every ground it sits on, in light, dark and the room.
 *
 * Takes its durations from the app's motion vocabulary (motion/tokens.ts) and its
 * colours from look/tokens.ts, and imports nothing else, so it is tested without React Native.
 */
import { DUR } from '../../motion/tokens.ts';
import type { LookColours } from '../tokens.ts';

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
  readonly disabled?: boolean;
};

/** A shape's colours: its fill ('transparent' shows the ground), its outline and its words. */
export type Shape = { readonly fill: string; readonly outline: string; readonly ink: string };
export type PillKind = 'filled' | 'outlined' | 'waiting';

/**
 * Holo's pills (MIX.md .pl): the one filled pill is the action, the rest are
 * outlined in ink. On a colour card (`onLead`) they take the card's ink, the
 * filled one with white words. A waiting pill is the quiet colour with muted
 * words, outlined in muted so it never melts into the page.
 */
export function pillShape(kind: PillKind, onLead: boolean, c: LookColours): Shape {
  if (kind === 'waiting') return { fill: c.quiet, outline: c.muted, ink: c.muted };
  if (onLead) return kind === 'filled'
    ? { fill: c.inkOnAccent, outline: c.inkOnAccent, ink: c.onInkOnAccent }
    : { fill: 'transparent', outline: c.inkOnAccent, ink: c.inkOnAccent };
  return kind === 'filled' ? { fill: c.action, outline: c.action, ink: c.onAction } : { fill: 'transparent', outline: c.ink, ink: c.ink };
}

/** Where a chip sits: on the page, on a colour card, or a sun chip of its own on the page. */
export type ChipTone = 'plain' | 'onSun' | 'sun';

/**
 * A chip is outlined; chosen, it fills with the selected colour, takes the
 * card's ink and draws a small tick before its words, so the state is not the
 * fill alone (founder, 2026-12-16; R10).
 */
export function chipShape(tone: ChipTone, on: boolean, c: LookColours): Shape & { readonly tick: string | null } {
  if (on) return { fill: c.soft, outline: c.inkOnAccent, ink: c.inkOnAccent, tick: c.inkOnAccent };
  if (tone === 'sun') return { fill: c.sun, outline: c.inkOnAccent, ink: c.inkOnAccent, tick: null };
  if (tone === 'onSun') return { fill: 'transparent', outline: c.inkOnAccent, ink: c.inkOnAccent, tick: null };
  return { fill: 'transparent', outline: c.ink, ink: c.ink, tick: null };
}

/**
 * An option (MIX.md .opt): an outlined pill with a radio ring at the right.
 * Chosen, it fills with the selected colour and its ring fills and takes a white tick.
 */
export function optionShape(chosen: boolean, c: LookColours): Shape & { readonly detail: string; readonly ring: string; readonly tick: string | null } {
  return chosen
    ? { fill: c.soft, outline: c.inkOnAccent, ink: c.inkOnAccent, detail: c.inkOnAccent, ring: c.inkOnAccent, tick: c.onInkOnAccent }
    : { fill: c.surface, outline: c.ink, ink: c.ink, detail: c.muted, ring: c.ink, tick: null };
}

/**
 * A switch (board M4 .sx): an outlined pill. Off, a 2 px ink outline with an ink
 * knob at the start; on, an ink fill with the knob at the end in the colour
 * words take on ink. The state is the knob's place and the fill, never a fill alone.
 */
export function switchLook(on: boolean, c: LookColours): { readonly fill: string; readonly outline: string; readonly knob: string; readonly end: boolean } {
  return on ? { fill: c.ink, outline: c.ink, knob: c.onInk, end: true } : { fill: 'transparent', outline: c.ink, knob: c.ink, end: false };
}

/**
 * The lead card and its button (M1, M3): periwinkle with the ink pill and white
 * words in every set, the colour card's filled pill (R10).
 */
export function leadButton(c: LookColours): { lead: string; fill: string; ink: string } {
  const pill = pillShape('filled', true, c);
  return { lead: c.sun, fill: pill.fill, ink: pill.ink };
}
