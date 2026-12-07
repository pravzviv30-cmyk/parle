/** A list row (theme.css .li): 60 high, a rule in the ground colour between rows. Put rows in a Card. */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookLines } from '../tokens.ts';
import { lookText } from './text.ts';

export function ListRow({ title, detail, value, leading, trailing, first, danger, onPress }: {
  title: string; detail?: string; value?: string; leading?: ReactNode; trailing?: ReactNode;
  /** The first row draws no rule above it. */ first?: boolean; danger?: boolean; onPress?: () => void;
}) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const body = <>
    {leading}
    <View style={{ flex: 1 }}>
      <Text style={[t.bold(16), { color: danger ? c.error : c.ink }]}>{title}</Text>
      {detail ? <Text style={[t.body(14), { color: c.muted }]}>{detail}</Text> : null}
    </View>
    {value ? <Text style={[t.body(14), { color: c.muted }]}>{value}</Text> : null}
    {trailing}
  </>;
  const frame = { minHeight: lookHeights.row, paddingVertical: 8, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12,
    borderTopWidth: first ? 0 : lookLines.field, borderTopColor: c.ground };
  if (!onPress) return <View style={frame}>{body}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={[title, detail, value].filter(Boolean).join(', ')} onPress={onPress}
    style={({ pressed }) => [frame, { opacity: pressed ? 0.7 : 1 }]}>{body}</Pressable>;
}
