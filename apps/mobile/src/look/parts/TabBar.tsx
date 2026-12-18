/**
 * The tab bar (theme.css .tb, .t, .off; MIX.md's bar since MF): presentational;
 * the navigator owns the routes. The current tab is an outlined pill with its
 * icon and label in a row, sized to its words; the others share what is left,
 * icon over label, 44 wide at least, so five tabs still fit at 320.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { PRESS_SCALE, pressTo, useReduceMotion } from '../../motion.ts';
import { tapSettled } from '../../motion/haptics.ts';
import { lookHeights, lookLines, lookRadii, lookShadow, lookType } from '../tokens.ts';
import { partMotion } from './partModel.ts';
import { lookText } from './text.ts';

export type TabItem = { key: string; label: string; icon: (props: { size: number; off: boolean }) => ReactNode;
  /** What a screen reader hears, when it says more than the label. */ spoken?: string; /** The old bar's Practice dot. */ dot?: boolean };

function Tab({ item, active, onSelect }: { item: TabItem; active: boolean; onSelect: (key: string) => void }) {
  const { colours: c } = useLook();
  const motion = partMotion('tab', useReduceMotion());
  const scale = useSharedValue(1);
  useEffect(() => () => { scale.value = 1; }, [scale]);
  const press = (to: number) => pressTo(scale, to, !motion.spring);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  // TalkBack and the keyboard open a tab with no press-in, so their tick waits for the press (F981).
  const ticked = useRef(false);
  return <Pressable accessibilityRole="tab" accessibilityLabel={item.spoken ?? item.label} accessibilityState={{ selected: active }}
    onPress={() => { if (!active && !ticked.current) tapSettled(); ticked.current = false; onSelect(item.key); }}
    onPressIn={() => { ticked.current = !active; if (!active) tapSettled(); press(PRESS_SCALE); }} onPressOut={() => press(1)}
    style={{ flexGrow: active ? 0 : 1, flexShrink: active ? 0 : 1, flexBasis: active ? 'auto' : 0, minWidth: lookHeights.target, minHeight: lookHeights.tab, alignItems: 'center', justifyContent: 'center' }}>
    <Reanimated.View style={[{ alignItems: 'center', gap: active ? 4 : 3, flexDirection: active ? 'row' : 'column',
      borderWidth: active ? lookLines.outline : 0, borderColor: c.ink, borderRadius: lookRadii.pill,
      paddingHorizontal: active ? 10 : 0, paddingVertical: active ? 6 : 0 }, pressed]}>
      <View>
        {item.icon({ size: lookLines.tabIcon, off: !active })}
        {item.dot ? <View aria-hidden style={{ position: 'absolute', top: 0, right: -2, width: 8, height: 8, borderRadius: lookRadii.pill, backgroundColor: c.action }} /> : null}
      </View>
      <Text numberOfLines={1} style={active ? [lookText().bold('small'), { color: c.ink }] : [lookText().tab(), { fontSize: lookType.text.tab, color: c.muted }]}>{item.label}</Text>
    </Reanimated.View>
  </Pressable>;
}

export function TabBar({ items, activeKey, onSelect }: { items: readonly TabItem[]; activeKey: string; onSelect: (key: string) => void }) {
  const { mode, room, colours: c } = useLook();
  const insets = useSafeAreaInsets();
  // The boards' soft lift above the bar, light only (founder, 2026-12-16; surfaceContract.test.ts).
  const shadow = lookShadow(mode, room);
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: c.surface,
    boxShadow: shadow?.tab,
    paddingTop: 8, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 8) }}>
    {items.map((item) => <Tab key={item.key} item={item} active={item.key === activeKey} onSelect={onSelect} />)}
  </View>;
}
