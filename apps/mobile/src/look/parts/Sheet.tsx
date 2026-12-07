/**
 * The sheet (theme.css .sheet, .scrim): the ground colour, top radius 32, a
 * grabber, a title and at most one filled button. Closes on a scrim press and
 * on Android back.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { NATIVE_DRIVER, useReduceMotion } from '../../motion.ts';
import { lookScrim } from '../../palette.ts';
import { lookPage, lookRadii } from '../tokens.ts';
import { FilledButton } from './Buttons.tsx';
import type { PrimaryAction } from './partModel.ts';
import { partMotion } from './partModel.ts';
import { lookText } from './text.ts';

export function Sheet({ open, onClose, title, children, primary }: {
  open: boolean; onClose: () => void; title: string; children?: ReactNode;
  primary?: PrimaryAction;
}) {
  const { theme, colours: c } = useLook();
  const insets = useSafeAreaInsets();
  const motion = partMotion('sheet', useReduceMotion());
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!open) return;
    shown.setValue(0);
    const enter = Animated.timing(shown, { toValue: 1, duration: motion.durationMs, useNativeDriver: NATIVE_DRIVER });
    enter.start();
    return () => enter.stop();
  }, [open, motion.durationMs, shown]);
  return <Modal visible={open} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: shown }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}
          style={{ flex: 1, backgroundColor: lookScrim.colour, opacity: lookScrim.opacity }} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal style={{ opacity: shown,
        transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [motion.travel, 0] }) }],
        backgroundColor: c.ground, borderTopLeftRadius: lookRadii.sheet, borderTopRightRadius: lookRadii.sheet,
        paddingTop: 10, paddingHorizontal: lookPage.side, paddingBottom: insets.bottom + 30, gap: 12 }}>
        <View style={{ width: 40, height: 5, borderRadius: lookRadii.grabber, backgroundColor: c.muted, opacity: 0.5, alignSelf: 'center' }} />
        <Text accessibilityRole="header" style={[lookText(theme).display(24), { color: c.ink }]}>{title}</Text>
        {children}
        {primary ? <FilledButton label={primary.label} onPress={primary.onPress} waiting={primary.waiting} waitingLabel={primary.waitingLabel} /> : null}
      </Animated.View>
    </View>
  </Modal>;
}
