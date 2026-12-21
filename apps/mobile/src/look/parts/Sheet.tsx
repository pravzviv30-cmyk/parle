/**
 * The sheet (theme.css .sheet, .scrim): the ground colour, top radius 32, a
 * grabber that drags it down, a title and at most one filled button. It rises
 * in and leaves the way it came; closes on a scrim press, a drag down, Android
 * back and VoiceOver's escape. A long body scrolls; the keyboard lifts it.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, findNodeHandle, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { useReduceMotion } from '../../motion.ts';
import { cancel, timing } from '../../motion/drive.ts';
import { DUR, EASE } from '../../motion/tokens.ts';
import { lookScrim } from '../../palette.ts';
import { lookHeights, lookPage, lookRadii } from '../tokens.ts';
import { FilledButton } from './Buttons.tsx';
import { WithoutPagePrimary } from './Page.tsx';
import type { PrimaryAction } from './partModel.ts';
import { partMotion } from './partModel.ts';
import { lookText } from './text.ts';

/** A drag past this, or a flick, closes the sheet (components.tsx Sheet). */
const DRAG_CLOSE = 70;

export function Sheet({ open, onClose, title, children, primary }: {
  open: boolean; onClose: () => void; title: string; children?: ReactNode;
  primary?: PrimaryAction;
}) {
  const { colours: c } = useLook();
  const insets = useSafeAreaInsets();
  const reduced = useReduceMotion();
  const motion = partMotion('sheet', reduced);
  const [present, setPresent] = useState(open);
  const shown = useSharedValue(0);
  const drag = useSharedValue(0);
  const heading = useRef<Text>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const still = useRef(reduced);
  still.current = reduced;
  useEffect(() => {
    if (open) { setPresent(true); drag.value = 0; }
    shown.value = timing(open ? 1 : 0, motion.durationMs, open ? EASE.out : EASE.in, reduced,
      (finished) => { if (finished && !open) setPresent(false); });
    return () => cancel(shown);
  }, [open, motion.durationMs, reduced, shown, drag]);
  const gesture = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderGrant: () => cancel(drag),
    onPanResponderMove: (_, g) => { drag.value = Math.max(0, g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > DRAG_CLOSE || g.vy > 0.8) { close.current(); return; }
      drag.value = timing(0, DUR.fast, EASE.out, still.current);
    },
    onPanResponderTerminate: () => { cancel(drag); drag.value = 0; },
  })).current;
  const focusTitle = () => {
    if (Platform.OS === 'web') { (heading.current as unknown as { focus?: () => void } | null)?.focus?.(); return; }
    const handle = findNodeHandle(heading.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  };
  const travel = motion.travel;
  const scrim = useAnimatedStyle(() => ({ opacity: shown.value }));
  const rise = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * travel + drag.value }] }));
  return <Modal visible={present} transparent animationType="none" onShow={focusTitle} onRequestClose={onClose} statusBarTranslucent>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Reanimated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}
          style={{ flex: 1, backgroundColor: lookScrim.colour, opacity: lookScrim.opacity }} />
      </Reanimated.View>
      <Reanimated.View accessibilityViewIsModal onAccessibilityEscape={onClose} {...(Platform.OS === 'web' ? { role: 'dialog', 'aria-modal': true } as object : {})}
        style={[{ maxHeight: '94%', backgroundColor: c.ground, borderTopLeftRadius: lookRadii.sheet, borderTopRightRadius: lookRadii.sheet,
          paddingHorizontal: lookPage.side, paddingBottom: insets.bottom + 30, gap: 12 }, rise]}>
        <View {...gesture.panHandlers} style={{ minHeight: lookHeights.target - 14, alignItems: 'center', justifyContent: 'center' }}>
          <View aria-hidden style={{ width: 40, height: 5, borderRadius: lookRadii.grabber, backgroundColor: c.muted, opacity: 0.5 }} />
        </View>
        <Text ref={heading} accessibilityRole="header" {...(Platform.OS === 'web' ? { tabIndex: -1 } as object : {})}
          style={[lookText().display('title3'), { color: c.ink }]}>{title}</Text>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ gap: 12 }}>
          <WithoutPagePrimary>{children}</WithoutPagePrimary>
        </ScrollView>
        {primary ? <FilledButton label={primary.label} onPress={primary.onPress} waiting={primary.waiting} waitingLabel={primary.waitingLabel} disabled={primary.disabled} /> : null}
      </Reanimated.View>
    </KeyboardAvoidingView>
  </Modal>;
}
