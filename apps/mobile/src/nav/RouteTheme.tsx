/**
 * The navigator's half of the DARK_READY rule (DECISIONS.md UI-008,
 * 2026-10-20): a route not yet rebuilt for dark renders under `<PinLight>`,
 * and a ready one follows the provider. Both navigators wrap every screen
 * through `screenLayout`, and the tab bar is wrapped by the focused route, so
 * the bar, the scene ground and the screen always agree.
 *
 * Stage 6 (S1): the route also picks its look, Bright Luvani or the device's
 * Citron or Corail, from the redesign ready list and the build flag.
 */
import type { ReactElement, ReactNode } from 'react';
import { LookScope, PinLight, useB, useLook } from '../main/bTheme.tsx';
import { b } from '../palette.ts';
import { lookColours } from '../look/tokens.ts';
import { pinnedLight, routeMode } from './darkReady.ts';
import { lookFor } from './redesignReady.ts';

export function RouteTheme({ route, children }: { route: string; children: ReactNode }): ReactElement {
  return <LookScope look={lookFor(route)}>{pinnedLight(route) ? <PinLight>{children}</PinLight> : <>{children}</>}</LookScope>;
}

/** The ground a route's scene paints before its screen draws. */
export function useRouteGround(): (route: string) => string {
  const { mode } = useB();
  const { theme } = useLook();
  return (route: string) => (lookFor(route) === 'new' ? lookColours[theme][routeMode(route, mode)].ground : b[routeMode(route, mode)].ground);
}
