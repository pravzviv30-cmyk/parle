/**
 * The toast (theme.css .toast): an ink pill with words in the surface colour.
 * No button; it leaves by itself after TOAST_HOLD_MS, with or without motion.
 * Over a pinned footer it sits TOAST_ABOVE_FOOTER up so it never covers it.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { NATIVE_DRIVER, useReduceMotion } from '../../motion.ts';
import { lookPage, lookRadii } from '../tokens.ts';
import { partMotion, TOAST_ABOVE_FOOTER, TOAST_HOLD_MS } from './partModel.ts';
import { lookText } from './text.ts';

export function Toast({ message, onDone, overFooter, leading }: {
  /** null hides it; a new message shows it again. */ message: string | null; onDone: () => void;
  overFooter?: boolean; /** Room for Cloud in the pill later. */ leading?: ReactNode;
}) {
  const { theme, colours: c } = useLook();
  const insets = useSafeAreaInsets();
  const motion = partMotion('toast', useReduceMotion());
  const shown = useRef(new Animated.Value(0)).current;
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!message) return;
    shown.setValue(0);
    const enter = Animated.timing(shown, { toValue: 1, duration: motion.durationMs, useNativeDriver: NATIVE_DRIVER });
    enter.start();
    const hold = setTimeout(() => {
      Animated.timing(shown, { toValue: 0, duration: motion.durationMs, useNativeDriver: NATIVE_DRIVER })
        .start(() => done.current());
    }, TOAST_HOLD_MS);
    return () => { clearTimeout(hold); enter.stop(); };
  }, [message, motion.durationMs, shown]);
  if (!message) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: lookPage.side, right: lookPage.side,
    bottom: overFooter ? TOAST_ABOVE_FOOTER : insets.bottom + 24, alignItems: 'center' }}>
    <Animated.View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ opacity: shown,
      transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [motion.travel, 0] }) }],
      backgroundColor: c.ink, borderRadius: lookRadii.pill, paddingVertical: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {leading}
      <Text style={[lookText(theme).bold(16), { color: c.surface }]}>{message}</Text>
    </Animated.View>
  </View>;
}
