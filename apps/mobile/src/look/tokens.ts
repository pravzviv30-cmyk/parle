/**
 * Mélange by name (stage 6 MF; DESIGN.md "Mélange (building behind the flag)").
 * The raw colours live in palette.ts, the only file allowed to hold hex; this
 * file names them and adds the one shared set of type, radii, heights and lines
 * (R11). It imports only the palette, so it is testable without React Native.
 *
 * Source: handoffs/redesign-2026-12/six-directions/palettes.json, key `melange`,
 * and MIX.md's components (Holo's pills, Pervenche's cards).
 */
import { melange, melangeShadows } from '../palette.ts';

/** One mode's colours. */
export type LookColours = { readonly [K in keyof typeof melange.light]: string };

export const lookColours: { readonly light: LookColours; readonly dark: LookColours } = { light: melange.light, dark: melange.dark };

/** The room is the near-black stage in both modes (melange-plan.md, decision 5). */
export function roomColours(): LookColours {
  return melange.room;
}

/** The set a subtree draws: the room's stage whatever the mode, else the mode's. RoomScope sets `room`. */
export function lookSet(mode: 'light' | 'dark', room: boolean): LookColours {
  return room ? melange.room : lookColours[mode];
}

/** The card's and the tab bar's soft shadows: light pages only; none in dark or the room. */
export function lookShadow(mode: 'light' | 'dark', room: boolean): typeof melangeShadows | null {
  return mode === 'light' && !room ? melangeShadows : null;
}

/** The type scale. Sizes in points; line heights as multiples. */
export const lookType = {
  display: { wordmark: 68, title1: 44, title2: 34, title3: 24, lineHeight: 1.12 },
  text: { large: 18, body: 16, small: 14, bodyLineHeight: 1.4, caps: 13, capsTracking: 0.08, tab: 11 },
  lineHeights: { tile: 1.35, row: 1.4, french: 1.18 },
} as const;

/**
 * Gabarito's three cuts (loaded in App.tsx only with the flag on) and the
 * tracking in em: none for text, -0.03 for headlines. A text style names the
 * face and sets no fontWeight, as Outfit's do: a weight beside a named face can
 * draw a fake bold. `bold` is the weight of `textBold`, for React Navigation's
 * theme fonts only (nav/theme.ts).
 */
export const lookFonts = {
  display: 'Gabarito-ExtraBold', text: 'Gabarito-Medium', textBold: 'Gabarito-Bold', textStrong: 'Gabarito-ExtraBold',
  bold: '700', tracking: 0, displayTracking: -0.03,
} as const;

/** Radii. Every control is a pill; cards are 28, the lead card 32. */
export const lookRadii = {
  card: 28,
  lead: 32,
  pill: 999,
  field: 18,
  note: 18,
  tile: 14,
  /** A tappable tile (theme.css .tile), S3. */
  tileCard: 20,
  skeleton: 12,
  /** A sheet's top corners and its grabber (theme.css .sheet). */
  sheet: 32,
  grabber: 3,
} as const;

/** Heights. Every target is 44 at least (R6); Holo's pills are 60, its fields 58, its options 62. */
export const lookHeights = { filled: 60, quiet: 60, target: 44, field: 58, option: 62, row: 60, mic: 84, tab: 52, tile: 64 } as const;

/** Line weights. Tab icons are drawn at 24 points; Holo's outlines are 2. */
export const lookLines = { icon: 4, tabIcon: 24, frame: 7, field: 2, error: 2, outline: 2 } as const;

/** Page padding: 62 at the top, 20 at the sides, 12 to 14 between blocks. */
export const lookPage = { top: 62, side: 20, gap: 12, gapWide: 14 } as const;
