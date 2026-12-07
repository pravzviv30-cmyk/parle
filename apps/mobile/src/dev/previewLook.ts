/**
 * The preview seam's look and mode (stage 6 S1): `?preview=<key>&look=citron|corail&mode=light|dark`.
 * `&theme=light|dark` is the older name for the mode and still works. Pure, so it is tested
 * without React Native; OnboardingPreview.tsx scopes every preview to what it returns.
 */
import type { LookTheme } from '../look/tokens.ts';

export function previewLook(search: string): { look: LookTheme | null; mode: 'light' | 'dark' | null } {
  const query = new URLSearchParams(search);
  const look = query.get('look');
  const mode = query.get('mode') ?? query.get('theme');
  return {
    look: look === 'citron' || look === 'corail' ? look : null,
    mode: mode === 'light' || mode === 'dark' ? mode : null,
  };
}
