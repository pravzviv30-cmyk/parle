/**
 * Citron or Corail, the device's choice (stage 6, S1; audit H2). A device key,
 * not an account key: the appearance mode is per account and read after
 * sign-in (MainAppearance.tsx), which is too late for the launch, onboarding
 * and the takeovers, and the theme is how this phone looks to whoever holds it.
 * The hook that reads and writes it is useLookThemeChoice.ts; this file is pure.
 */
import type { LookTheme } from '../look/tokens.ts';

/** The device key (docs/STATE_AND_STORAGE.md). Sign-out leaves it, as it leaves the haptics choice. */
export const LOOK_THEME_KEY = '@luvani/look-theme/v1';

/** A stored value, or the fallback when there is none or it is not a theme. */
export function parseLookTheme(value: string | null, fallback: LookTheme): LookTheme {
  return value === 'citron' || value === 'corail' ? value : fallback;
}

type Env = { EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT?: string | undefined; EXPO_PUBLIC_LUVANI_LOOK?: string | undefined };

/** Citron, unless a local development build asks for Corail (scripts/dev/canvasFree.mjs --look corail). */
export function defaultLookTheme(env: Env): LookTheme {
  return env.EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT === '1' && env.EXPO_PUBLIC_LUVANI_LOOK === 'corail' ? 'corail' : 'citron';
}
