/**
 * Reads and writes the device's theme (main/themeChoice.ts) at the app root,
 * beside the fonts. With the redesign flag off it reads nothing, so a store
 * build's launch is unchanged.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LookTheme } from '../look/tokens.ts';
import { createThemeChoice, defaultLookTheme } from './themeChoice.ts';

// Read as literals, because Expo inlines EXPO_PUBLIC_ names at build time.
const FALLBACK = defaultLookTheme({
  EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT: process.env.EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT,
  EXPO_PUBLIC_LUVANI_LOOK: process.env.EXPO_PUBLIC_LUVANI_LOOK,
});

export function useLookThemeChoice(enabled: boolean): { theme: LookTheme; setTheme: (value: LookTheme) => void } {
  const [theme, setState] = useState<LookTheme>(FALLBACK);
  const choice = useRef<ReturnType<typeof createThemeChoice> | null>(null);
  choice.current ??= createThemeChoice(AsyncStorage, FALLBACK, setState);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void choice.current!.load(() => live);
    return () => { live = false; };
  }, [enabled]);
  const setTheme = useCallback((value: LookTheme) => { void choice.current!.choose(value); }, []);
  return { theme, setTheme };
}
