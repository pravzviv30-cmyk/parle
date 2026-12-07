/** A choice (theme.css .opt): 60 high; chosen is an ink border on the quiet colour. */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookLines, lookRadii } from '../tokens.ts';
import { lookText } from './text.ts';

export function Option({ label, detail, chosen, onPress, leading, single = true }: {
  label: string; detail?: string; chosen: boolean; onPress: () => void; leading?: ReactNode; /** false for a pick-many list */ single?: boolean;
}) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  return <Pressable accessibilityRole={single ? 'radio' : 'checkbox'} accessibilityState={single ? { selected: chosen } : { checked: chosen }}
    accessibilityLabel={detail ? `${label}, ${detail}` : label} onPress={onPress}
    style={({ pressed }) => ({ minHeight: lookHeights.option, borderRadius: lookRadii.option, borderWidth: lookLines.field,
      borderColor: chosen ? c.ink : 'transparent', backgroundColor: chosen ? c.quiet : c.surface, flexDirection: 'row',
      alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 16, opacity: pressed ? 0.85 : 1 })}>
    {leading}
    <View style={{ flex: 1 }}>
      <Text style={[t.bold(16), { color: c.ink }]}>{label}</Text>
      {detail ? <Text style={[t.body(14), { color: c.muted }]}>{detail}</Text> : null}
    </View>
  </Pressable>;
}
