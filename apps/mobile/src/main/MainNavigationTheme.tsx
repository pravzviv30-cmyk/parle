/**
 * Navigation and the status bar follow the mode the focused route draws in
 * (UI-008, 2026-10-20; the pattern from Codex's MainNavigationTheme). A route
 * pinned light by DARK_READY gets the light container theme and a dark status
 * bar even when the device is dark, so the clock always reads on its ground.
 * Stage 6 (S1): a route on the redesign ready list, with the flag on, gets its
 * Citron or Corail container theme instead.
 */
import { useEffect, useState, type ReactNode } from 'react';
import type { NavigationContainerRefWithCurrent, ParamListBase, Theme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { b } from '../palette.ts';
import { lookNavThemes, navThemes } from '../nav/theme.ts';
import { routeMode } from '../nav/darkReady.ts';
import { lookFor } from '../nav/redesignReady.ts';
import { useB, useLook } from './bTheme.tsx';

export function MainNavigationTheme<P extends ParamListBase>({ navigationRef, children }: {
  /** The container's ref: the focused leaf route is read from its state events. */
  navigationRef: NavigationContainerRefWithCurrent<P>;
  children: (theme: Theme) => ReactNode;
}) {
  const { mode } = useB();
  const { theme } = useLook();
  const [route, setRoute] = useState<string | undefined>(undefined);
  useEffect(() => {
    const follow = () => setRoute(navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined);
    follow();
    const offState = navigationRef.addListener('state', follow);
    const offReady = navigationRef.addListener('ready', follow);
    return () => { offState(); offReady(); };
  }, [navigationRef]);
  const drawn = routeMode(route, mode);
  return <>
    <StatusBar style={b[drawn].statusBar} />
    {children(lookFor(route) === 'new' ? lookNavThemes[theme][drawn] : navThemes[drawn])}
  </>;
}
