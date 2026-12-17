/**
 * The navigator's tab bar in Mélange (stage 6, S3): the TabBar part fed by the
 * bottom-tab navigator, so the current tab is the part's content-sized outlined
 * pill with its label (MF). It keeps LuvaniTabBar's press rule (the
 * tabPress event, then navigate, then the announcement), its labels, the
 * Practice dot and its spoken label (nav/tabBarModel.ts; F1393). Four tabs
 * (S3b): the library (the Explore route) is not drawn and lights Speak.
 */
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { JourneyMark, PracticeMark, SpeakMark, TodayMark, type MarkProps } from '../marks/Marks.tsx';
import { TabBar, type TabItem } from '../parts/TabBar.tsx';
import { LOOK_TABS, lookTabFor, TAB_LABELS, tabAccessibilityLabel, tabDot } from '../../nav/tabBarModel.ts';
import { announceTab, useDueCount } from '../../nav/LuvaniTabBar.tsx';

const MARKS: Readonly<Record<string, (props: MarkProps) => ReturnType<typeof TodayMark>>> = {
  Home: TodayMark, Tutor: SpeakMark, Practice: PracticeMark, MyFrench: JourneyMark,
};

export function LookTabBar({ state, navigation }: BottomTabBarProps) {
  // Re-read on every tab change, as LuvaniTabBar does, so finishing a sitting clears the dot.
  const due = useDueCount(state.index);
  const items: TabItem[] = state.routes.filter((route) => (LOOK_TABS as readonly string[]).includes(route.name)).map((route) => {
    const Mark = MARKS[route.name] ?? TodayMark;
    const dot = tabDot(route.name, due);
    return { key: route.key, label: TAB_LABELS[route.name] ?? route.name, spoken: tabAccessibilityLabel(route.name, dot), dot: dot === true,
      icon: ({ size, off }) => <Mark size={size} off={off} /> };
  });
  const onSelect = (key: string) => {
    const route = state.routes.find((r) => r.key === key);
    if (!route) return;
    const focused = state.routes[state.index]?.key === key;
    const event = navigation.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) {
      navigation.navigate(route.name as never);
      announceTab(route.name);
    }
  };
  const lit = lookTabFor(state.routes[state.index]?.name ?? '');
  return <TabBar items={items} activeKey={state.routes.find((r) => r.name === lit)?.key ?? ''} onSelect={onSelect} />;
}
