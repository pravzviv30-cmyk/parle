/** Loading is blocks in the quiet tint (theme.css .sk, P5): no shimmer, no spinner. */
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookRadii } from '../tokens.ts';

export function Skeleton({ height, width = '100%' }: { height: number; width?: number | `${number}%` }) {
  const { colours: c } = useLook();
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ height, width, borderRadius: lookRadii.skeleton, backgroundColor: c.quiet }} />;
}
