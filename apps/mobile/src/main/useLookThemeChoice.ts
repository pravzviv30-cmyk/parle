/**
 * Reads and writes the device's theme (main/themeChoice.ts) at the app root,
 * beside the fonts. With the redesign flag off it reads nothing, so a store
 * build's launch is unchanged.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LookTheme } from '../look/tokens.ts';
import { LOOK_THEME_KEY, defaultLookTheme, parseLookTheme } from './themeChoice.ts';

// Read as literals, because Expo inlines EXPO_PUBLIC_ names at build time.
const FALLBACK = defaultLookTheme({
  EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT: process.env.EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT,
  EXPO_PUBLIC_LUVANI_LOOK: process.env.EXPO_PUBLIC_LUVANI_LOOK,
});

export function useLookThemeChoice(enabled: boolean): { theme: LookTheme; setTheme: (value: LookTheme) => void } {
  const [theme, setState] = useState<LookTheme>(FALLBACK);
  /** A choice made before the stored one arrives wins over it. */
  const chosen = useRef(false);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    AsyncStorage.getItem(LOOK_THEME_KEY).then(
      (value) => { if (live && !chosen.current) setState(parseLookTheme(value, FALLBACK)); },
      () => { /* A device preference is best effort: the default stands. */ },
    );
    return () => { live = false; };
  }, [enabled]);
  const setTheme = useCallback((value: LookTheme) => {
    chosen.current = true;
    setState(value);
    // One write after another, so the last choice is the one stored.
    const work = writes.current.then(() => AsyncStorage.setItem(LOOK_THEME_KEY, value));
    writes.current = work.catch(() => {});
  }, []);
  return { theme, setTheme };
}
