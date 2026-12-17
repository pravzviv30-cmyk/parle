/** Loading is blocks in the line colour (theme.css .sk, P5; MF): no shimmer, no spinner. */
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookRadii } from '../tokens.ts';

export function Skeleton({ height, width = '100%' }: { height: number; width?: number | `${number}%` }) {
  const { colours: c } = useLook();
  return <View aria-hidden
    style={{ height, width, borderRadius: lookRadii.skeleton, backgroundColor: c.line }} />;
}
