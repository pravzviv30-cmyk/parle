/**
 * Navigation's own theme. The linking map is `linking.ts`, re-exported here.
 *
 * NavigationContainer paints its background before any screen renders, and its
 * default light theme is white — so without this the pale lilac ground breaks
 * to white at every edge and, worse, flashes white through every transition.
 */

import type { Theme } from '@react-navigation/native';
import { DefaultTheme } from '@react-navigation/native';
import { font } from '../theme.ts';
import { b } from '../palette.ts';
import { lookColours, lookFonts, type LookTheme } from '../look/tokens.ts';

/**
 * The navigation theme for one mode (UI-008, 2026-10-20). Light is the paper
 * theme exactly as before; dark paints the M3 ground and surfaces, so a
 * transition edge never flashes the other mode.
 */
export function navThemeFor(mode: 'light' | 'dark'): Theme {
  const t = b[mode];
  return {
    ...DefaultTheme,
    dark: mode === 'dark',
    colors: {
      ...DefaultTheme.colors,
      background: t.ground,
      card: t.card,
      text: t.text,
      border: t.line,
      primary: t.text,
      notification: t.text,
    },
    fonts: {
      ...DefaultTheme.fonts,
      regular: { fontFamily: font.regular, fontWeight: '400' },
      medium: { fontFamily: font.medium, fontWeight: '500' },
      bold: { fontFamily: font.bold, fontWeight: '700' },
      heavy: { fontFamily: font.bold, fontWeight: '700' },
    },
  };
}

export const navTheme: Theme = navThemeFor('light');

/** Both themes, built once, so the container is handed a stable object. */
export const navThemes = { light: navTheme, dark: navThemeFor('dark') } as const;

/**
 * Citron's and Corail's container themes (stage 6 S1), for a route on the
 * redesign ready list with the flag on, so a transition edge never flashes
 * Bright Luvani's ground under a rebuilt screen.
 */
function lookNavThemeFor(theme: LookTheme, mode: 'light' | 'dark'): Theme {
  const t = lookColours[theme][mode];
  const f = lookFonts[theme];
  return {
    ...DefaultTheme,
    dark: mode === 'dark',
    colors: { ...DefaultTheme.colors, background: t.ground, card: t.surface, text: t.ink, border: t.quiet, primary: t.ink, notification: t.ink },
    fonts: {
      ...DefaultTheme.fonts,
      regular: { fontFamily: f.text, fontWeight: '400' },
      medium: { fontFamily: f.textBold, fontWeight: f.bold },
      bold: { fontFamily: f.textStrong, fontWeight: '700' },
      heavy: { fontFamily: f.display, fontWeight: '800' },
    },
  };
}

export const lookNavThemes: { readonly [T in LookTheme]: { readonly light: Theme; readonly dark: Theme } } = {
  citron: { light: lookNavThemeFor('citron', 'light'), dark: lookNavThemeFor('citron', 'dark') },
  corail: { light: lookNavThemeFor('corail', 'light'), dark: lookNavThemeFor('corail', 'dark') },
};

/** The web address map lives in `linking.ts`, which loads without react-native so its tests can run it. */
export { linking } from './linking.ts';
