/**
 * A choice (MIX.md .opt, Holo since MF): a 62 high pill outlined in ink, with a
 * 24 point radio ring at the right. Chosen, it fills with the selected colour
 * and its ring fills and takes a white tick (optionShape in partModel.ts).
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { OkMark } from '../marks/Marks.tsx';
import { lookHeights, lookLines, lookRadii } from '../tokens.ts';
import { optionShape } from './partModel.ts';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

export function Option({ label, detail, chosen, onPress, leading, single = true }: {
  label: string; detail?: string; chosen: boolean; onPress: () => void; leading?: ReactNode; /** false for a pick-many list */ single?: boolean;
}) {
  const { colours: c } = useLook();
  const t = lookText();
  const o = optionShape(chosen, c);
  return <Tap tile choice role={single ? 'radio' : 'checkbox'} state={{ checked: chosen }} checked={chosen}
    label={detail ? `${label}, ${detail}` : label} onPress={onPress}
    surface={{ minHeight: lookHeights.option, borderRadius: lookRadii.pill, borderWidth: lookLines.outline,
      borderColor: o.outline, backgroundColor: o.fill, flexDirection: 'row',
      alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 22, paddingRight: 16 }}>
    {leading}
    <View style={{ flex: 1 }}>
      <Text style={[t.bold('body'), { color: o.ink }]}>{label}</Text>
      {detail ? <Text style={[t.body('small'), { color: o.detail }]}>{detail}</Text> : null}
    </View>
    <View aria-hidden style={{ width: 24, height: 24, borderRadius: lookRadii.pill, borderWidth: lookLines.outline, borderColor: o.ring,
      backgroundColor: o.tick ? o.ring : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {o.tick ? <OkMark size={16} colour={o.tick} /> : null}
    </View>
  </Tap>;
}
