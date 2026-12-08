/**
 * The toast (theme.css .toast): an ink pill with words in the surface colour.
 * No button; it leaves by itself after TOAST_HOLD_MS, with or without motion.
 * Over a pinned footer it sits TOAST_ABOVE_FOOTER up so it never covers it.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { useReduceMotion } from '../../motion.ts';
import { cancel, timing } from '../../motion/drive.ts';
import { EASE } from '../../motion/tokens.ts';
import { lookPage, lookRadii } from '../tokens.ts';
import { partMotion, TOAST_ABOVE_FOOTER, TOAST_HOLD_MS } from './partModel.ts';
import { lookText } from './text.ts';

export function Toast({ message, onDone, overFooter, leading }: {
  /** null hides it; a new message shows it again. */ message: string | null; onDone: () => void;
  overFooter?: boolean; /** Room for Cloud in the pill later. */ leading?: ReactNode;
}) {
  const { theme, colours: c } = useLook();
  const insets = useSafeAreaInsets();
  const reduced = useReduceMotion();
  const motion = partMotion('toast', reduced);
  const shown = useSharedValue(0);
  const done = useRef(onDone);
  done.current = onDone;
  // iOS has no live regions, and the toast cannot be focused, so it is said (settings/TroubleLine.tsx).
  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  useEffect(() => {
    if (!message) return;
    cancel(shown);
    shown.value = 0;
    shown.value = timing(1, motion.durationMs, EASE.out, reduced);
    const hold = setTimeout(() => {
      shown.value = timing(0, motion.durationMs, EASE.in, reduced, (finished) => { if (finished) done.current(); });
    }, TOAST_HOLD_MS);
    return () => { clearTimeout(hold); cancel(shown); };
  }, [message, motion.durationMs, reduced, shown]);
  const travel = motion.travel;
  const look = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * travel }] }));
  if (!message) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: lookPage.side, right: lookPage.side,
    bottom: overFooter ? TOAST_ABOVE_FOOTER : insets.bottom + 24, alignItems: 'center' }}>
    <Reanimated.View accessibilityLiveRegion="polite" accessibilityRole="alert" style={[{
      backgroundColor: c.ink, borderRadius: lookRadii.pill, paddingVertical: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 }, look]}>
      {leading}
      <Text style={[lookText(theme).bold(16), { color: c.surface }]}>{message}</Text>
    </Reanimated.View>
  </View>;
}
