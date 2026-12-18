/**
 * The press every tappable part shares (DESIGN.md, The press): the drawn
 * surface scales to PRESS_SCALE on the press spring, or PRESS_SCALE_TILE for an
 * option or an icon button, and springs back on lift. Still under Reduce
 * Motion. The press also answers in the hand (DESIGN.md, Haptics): a choice
 * ticks, any other press is a light impact, and both stay still while the
 * haptic switch is off or a microphone or live room holds the audio. It
 * answers on the press, not press-in, so a scroll that starts on a part stays
 * silent. A part's own; views use the parts, never Tap.
 */
import type { ReactNode } from 'react';
import { Pressable, type AccessibilityRole, type AccessibilityState, type ViewStyle } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { PRESS_SCALE, PRESS_SCALE_TILE, pressTo, useReduceMotion } from '../../motion.ts';
import { pressed, tapSettled } from '../../motion/haptics.ts';

export function Tap({ label, onPress, role = 'button', state, checked, disabled, tile, choice, hitSlop, surface, children }: {
  label: string; onPress: () => void; role?: AccessibilityRole; state?: AccessibilityState; checked?: boolean;
  disabled?: boolean; /** Options and icon buttons press deeper. */ tile?: boolean;
  /** Options and chips: a selection tick in place of the light impact. */ choice?: boolean; hitSlop?: number;
  /** The part's own drawn surface; never a view's style. */ surface: ViewStyle; children: ReactNode;
}) {
  const reduced = useReduceMotion();
  const scale = useSharedValue(1);
  const sunk = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ ...state, disabled: !!disabled }}
    aria-checked={checked} disabled={disabled} hitSlop={hitSlop} style={surface.alignSelf ? { alignSelf: surface.alignSelf } : undefined}
    onPress={() => { if (choice) tapSettled(); else pressed(); onPress(); }}
    onPressIn={() => pressTo(scale, tile ? PRESS_SCALE_TILE : PRESS_SCALE, reduced)} onPressOut={() => pressTo(scale, 1, reduced)}>
    <Reanimated.View style={[surface, sunk]}>{children}</Reanimated.View>
  </Pressable>;
}
