/**
 * The appearance context and the hooks a part reads it through (DECISIONS.md
 * UI-008, 2026-10-20). A leaf: it imports only React and the palette, so
 * components.tsx and layout.tsx can read the theme without pulling auth or
 * storage in behind them. `MainAppearanceProvider` (MainAppearance.tsx) is the
 * one place that resolves a mode and provides it.
 *
 * Stage 6 adds two fields rather than a second provider: `look`, which a route
 * or surface sets with `<LookScope>` from the redesign ready list
 * (nav/redesignReady.ts); and `room`, which RoomScope sets with `<RoomOn>` so the
 * room draws its near-black stage in both modes (MF). `useLook()` hands a rebuilt
 * view Mélange's tokens for its mode, or the room's. Those come from leaves too:
 * look/tokens.ts imports only the palette, redesignReady.ts nothing. Mélange is
 * the one theme (MF): the device's Citron or Corail choice is retired.
 *
 * Outside any provider (the launch, onboarding, sign up) the default value is
 * light, and `<PinLight>` re-provides light explicitly wherever a subtree must
 * not follow the device.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { b, mainApp, type BTokens } from '../palette.ts';
import type { DisplayPreference, MainMode } from './appearanceModel.ts';
import { themedStyles } from './themedStyles.ts';
import { lookSet, type LookColours } from '../look/tokens.ts';
import type { Look } from '../nav/redesignReady.ts';

/** The tokens of one mode, with the mode they belong to. */
export type B = BTokens & { readonly mode: MainMode };

const withMode: { readonly [M in MainMode]: B } = {
  light: { ...b.light, mode: 'light' },
  dark: { ...b.dark, mode: 'dark' },
};

export type AppearanceValue = {
  mode: MainMode;
  colors: { [K in keyof typeof mainApp.light]: string };
  b: B;
  preference: DisplayPreference;
  setPreference: (value: DisplayPreference) => void;
  error: string | null;
  /** What this subtree draws: Bright Luvani, or Mélange. Set per route and surface. */
  look: Look;
  /** Inside the room (RoomScope): the near-black stage, whatever the mode. */
  room: boolean;
};

type Rest = Pick<AppearanceValue, 'preference' | 'setPreference' | 'error' | 'look' | 'room'>;
const restOf = (value: AppearanceValue): Rest => ({
  preference: value.preference, setPreference: value.setPreference, error: value.error, look: value.look, room: value.room,
});

/** The value for one mode, keeping whatever preference, look, room and setter it was given. */
export function appearanceFor(mode: MainMode, rest: Rest): AppearanceValue {
  return { mode, colors: mainApp[mode], b: withMode[mode], ...rest };
}

export const Appearance = createContext<AppearanceValue>(
  appearanceFor('light', { preference: 'system', setPreference: () => {}, error: null, look: 'bright', room: false }),
);

/** The B tokens of the mode this subtree draws in, plus `mode`. */
export function useB(): B {
  return useContext(Appearance).b;
}

/**
 * A StyleSheet built from the tokens once per mode and shared by every caller
 * of the same `make` (main/themedStyles.ts), so a themed part allocates
 * nothing per render. `make` must be a module-level function, never an
 * inline arrow.
 */
export function useThemedStyles<T>(make: (t: B) => T): T {
  return themedStyles(make, useB());
}

/** Re-provides `mode` to a subtree, keeping the learner's stored preference. */
export function ModeScope({ mode, children }: { mode: MainMode; children: ReactNode }) {
  const outer = useContext(Appearance);
  const value = useMemo(
    () => (outer.mode === mode ? outer : appearanceFor(mode, restOf(outer))),
    [outer, mode],
  );
  return <Appearance.Provider value={value}>{children}</Appearance.Provider>;
}

/** A subtree that stays light whatever the device or the stored choice says. */
export function PinLight({ children }: { children: ReactNode }) {
  return <ModeScope mode="light">{children}</ModeScope>;
}

/** Marks a subtree as the room, so useLook hands it the near-black stage (RoomScope, MF). */
export function RoomOn({ children }: { children: ReactNode }) {
  const outer = useContext(Appearance);
  const value = useMemo(() => (outer.room ? outer : appearanceFor(outer.mode, { ...restOf(outer), room: true })), [outer]);
  return <Appearance.Provider value={value}>{children}</Appearance.Provider>;
}

/** Re-provides the look a route or surface draws (nav/redesignReady.ts). */
export function LookScope({ look, children }: { look: Look; children: ReactNode }) {
  const outer = useContext(Appearance);
  const value = useMemo(() => (outer.look === look ? outer : appearanceFor(outer.mode, { ...restOf(outer), look })), [outer, look]);
  return <Appearance.Provider value={value}>{children}</Appearance.Provider>;
}

/** The look this subtree draws, the mode, whether it is the room, and Mélange's tokens for that. */
export function useLook(): { look: Look; mode: MainMode; room: boolean; colours: LookColours } {
  const { look, mode, room } = useContext(Appearance);
  return { look, mode, room, colours: lookSet(mode, room) };
}
