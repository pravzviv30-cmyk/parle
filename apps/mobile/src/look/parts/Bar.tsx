/** Honest progress (theme.css .bar): 8 high, ink on the quiet colour. */
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookRadii } from '../tokens.ts';

export function Bar({ done, total, label }: { done: number; total: number; label: string }) {
  const { colours: c } = useLook();
  const share = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0;
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: total, now: done }}
    style={{ height: 8, borderRadius: lookRadii.pill, backgroundColor: c.quiet, overflow: 'hidden', flex: 1 }}>
    <View style={{ height: '100%', width: `${share * 100}%`, borderRadius: lookRadii.pill, backgroundColor: c.ink }} />
  </View>;
}
