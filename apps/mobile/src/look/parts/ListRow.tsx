/** A list row (theme.css .li): 60 high, a rule in the line colour between rows (MF). Put rows in a Card. */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookLines } from '../tokens.ts';
import { Pill } from './Chip.tsx';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

export function ListRow({ title, detail, value, leading, trailing, lock, first, danger, onPress }: {
  title: string; detail?: string; value?: string; leading?: ReactNode; trailing?: ReactNode;
  /** A locked row (S3): the plan's badge, and what a screen reader says, lockSaid's "Locked. Part of Core." */ lock?: { label: string; said: string };
  /** The first row draws no rule above it. */ first?: boolean; danger?: boolean; onPress?: () => void;
}) {
  const { colours: c } = useLook();
  const t = lookText();
  const body = <>
    {leading}
    <View style={{ flex: 1 }}>
      <Text style={[t.bold('body'), { color: danger ? c.error : c.ink }]}>{title}</Text>
      {detail ? <Text style={[t.body('small'), { color: c.muted }]}>{detail}</Text> : null}
    </View>
    {value ? <Text style={[t.body('small'), { color: c.muted }]}>{value}</Text> : null}
    {lock || trailing ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{lock ? <Pill tone="lock" label={lock.label} /> : null}{trailing}</View> : null}
  </>;
  const frame = { minHeight: lookHeights.row, paddingVertical: 8, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12,
    borderTopWidth: first ? 0 : lookLines.field, borderTopColor: c.line };
  if (!onPress) return <View style={frame}>{body}</View>;
  return <Tap label={[title, detail, value].filter(Boolean).join(', ') + (lock?.said ? `. ${lock.said}` : '')} onPress={onPress} surface={frame}>{body}</Tap>;
}
