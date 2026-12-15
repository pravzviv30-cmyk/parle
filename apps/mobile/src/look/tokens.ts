/**
 * Citron and Corail by name (stage 6, S1; DESIGN.md "Citron and Corail
 * (building behind the flag)"). The raw colours live in palette.ts, the only
 * file allowed to hold hex; this file names them and adds the one shared set of
 * type, radii, heights and lines both themes use (R11). It imports only the
 * palette, so it is testable without React Native.
 *
 * Source: handoffs/redesign-2026-12/stage5/tokens.md. `.tl.b` (white on the
 * second accent) failed contrast in three sets and has no token.
 */
import { citron, corail } from '../palette.ts';

export type LookTheme = 'citron' | 'corail';
export const LOOK_THEMES: readonly LookTheme[] = ['citron', 'corail'];

/** One theme's colours in one mode. */
export type LookColours = { readonly [K in keyof typeof citron.light]: string };

export const lookColours: { readonly [T in LookTheme]: { readonly light: LookColours; readonly dark: LookColours } } = { citron, corail };

/** The room is dark in both themes, always, with the dark set (theme.css:213-214). */
export function roomColours(theme: LookTheme): LookColours {
  return lookColours[theme].dark;
}

/** The type scale, one for both themes. Sizes in points; line heights as multiples. */
export const lookType = {
  display: { wordmark: 68, title1: 44, title2: 34, title3: 24, lineHeight: 1.12 },
  text: { large: 18, body: 16, small: 14, bodyLineHeight: 1.4, caps: 13, capsTracking: 0.08, tab: 11 },
  lineHeights: { tile: 1.35, row: 1.4, french: 1.18 },
} as const;

/**
 * Each theme's two fonts (loaded in App.tsx only with the flag on) and its
 * tracking in em. A text style names the face and sets no fontWeight, as
 * Outfit's do: a weight beside a named face can draw a fake bold. `bold` is the
 * weight of `textBold`, for React Navigation's theme fonts only (nav/theme.ts).
 */
export const lookFonts = {
  citron: { display: 'BricolageGrotesque-ExtraBold', text: 'Figtree-Regular', textBold: 'Figtree-SemiBold', textStrong: 'Figtree-Bold', bold: '600', tracking: -0.02 },
  corail: { display: 'Baloo2-ExtraBold', text: 'Nunito-Regular', textBold: 'Nunito-Bold', textStrong: 'Nunito-Bold', bold: '700', tracking: 0 },
} as const;

/** Radii. Cards differ by theme; everything else is shared. */
export const lookRadii = {
  card: { citron: 28, corail: 30 },
  lead: { citron: 40, corail: 30 },
  pill: 999,
  field: 18,
  option: 20,
  note: 18,
  tile: 14,
  /** A tappable tile (theme.css .tile), S3. */
  tileCard: 20,
  skeleton: 12,
  /** A sheet's top corners and its grabber (theme.css .sheet). */
  sheet: 32,
  grabber: 3,
} as const;

/** Heights. Every target is 44 at least (R6). */
export const lookHeights = { filled: 58, quiet: 52, target: 44, field: 56, option: 60, row: 60, mic: 84, tab: 52, tile: 64 } as const;

/** Line weights. Tab icons are drawn at 30 points. */
export const lookLines = { icon: 4, tabIcon: 30, frame: 7, field: 2, error: 2 } as const;

/** Page padding: 62 at the top, 20 at the sides, 12 to 14 between blocks. */
export const lookPage = { top: 62, side: 20, gap: 12, gapWide: 14 } as const;
