/**
 * The navigator's tab bar in Citron and Corail (stage 6, S3): the TabBar part
 * fed by the bottom-tab navigator. It keeps LuvaniTabBar's press rule (the
 * tabPress event, then navigate) and its labels (nav/tabBarModel.ts).
 */
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { ExploreMark, JourneyMark, PracticeMark, SpeakMark, TodayMark, type MarkProps } from '../marks/Marks.tsx';
import { TabBar, type TabItem } from '../parts/TabBar.tsx';
import { TAB_LABELS } from '../../nav/tabBarModel.ts';

const MARKS: Readonly<Record<string, (props: MarkProps) => ReturnType<typeof TodayMark>>> = {
  Home: TodayMark, Explore: ExploreMark, Tutor: SpeakMark, Practice: PracticeMark, MyFrench: JourneyMark,
};

export function LookTabBar({ state, navigation }: BottomTabBarProps) {
  const items: TabItem[] = state.routes.map((route) => {
    const Mark = MARKS[route.name] ?? TodayMark;
    return { key: route.key, label: TAB_LABELS[route.name] ?? route.name, icon: ({ size, off }) => <Mark size={size} off={off} /> };
  });
  const onSelect = (key: string) => {
    const route = state.routes.find((r) => r.key === key);
    if (!route) return;
    const focused = state.routes[state.index]?.key === key;
    const event = navigation.emit({ type: 'tabPress', target: key, canPreventDefault: true });
    if (!focused && !event.defaultPrevented) navigation.navigate(route.name as never);
  };
  return <TabBar items={items} activeKey={state.routes[state.index]?.key ?? ''} onSelect={onSelect} />;
}
