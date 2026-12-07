/** The tab bar (theme.css .tb, .t, .off): presentational; the navigator owns the routes. */
import { useEffect, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { PRESS_SCALE, pressTo, useReduceMotion } from '../../motion.ts';
import { lookHeights, lookLines, lookType } from '../tokens.ts';
import { partMotion } from './partModel.ts';
import { lookText } from './text.ts';

export type TabItem = { key: string; label: string; icon: (props: { size: number; off: boolean }) => ReactNode };

function Tab({ item, active, onSelect }: { item: TabItem; active: boolean; onSelect: (key: string) => void }) {
  const { theme, colours: c } = useLook();
  const motion = partMotion('tab', useReduceMotion());
  const scale = useSharedValue(1);
  useEffect(() => () => { scale.value = 1; }, [scale]);
  const press = (to: number) => pressTo(scale, to, !motion.spring);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Pressable accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: active }}
    onPress={() => onSelect(item.key)} onPressIn={() => press(PRESS_SCALE)} onPressOut={() => press(1)}
    style={{ flex: 1, minHeight: lookHeights.tab, alignItems: 'center', justifyContent: 'center' }}>
    <Reanimated.View style={[{ alignItems: 'center', gap: 3 }, pressed]}>
      {item.icon({ size: lookLines.tabIcon, off: !active })}
      <Text numberOfLines={1} style={[lookText(theme).tab(), { fontSize: lookType.text.tab, color: active ? c.ink : c.muted }]}>{item.label}</Text>
    </Reanimated.View>
  </Pressable>;
}

export function TabBar({ items, activeKey, onSelect }: { items: readonly TabItem[]; activeKey: string; onSelect: (key: string) => void }) {
  const { colours: c } = useLook();
  const insets = useSafeAreaInsets();
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: c.surface,
    paddingTop: 8, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 8) }}>
    {items.map((item) => <Tab key={item.key} item={item} active={item.key === activeKey} onSelect={onSelect} />)}
  </View>;
}
