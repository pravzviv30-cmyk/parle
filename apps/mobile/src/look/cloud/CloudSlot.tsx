/**
 * The one way a screen draws Cloud (stage 6, S2). The host declares the ground
 * it draws on; the model decides whether Cloud may sit there (never on a dark
 * ground, MF) and which still to draw, in Cloud's one set of colours.
 * Decorative unless a label is given. S10 swaps the still for cloud.riv behind these props.
 */
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { cloudColours } from '../../palette.ts';
import { CloudStill } from './CloudStill.tsx';
import { peekBox, stillFor, type CloudGround, type CloudItem, type CloudMood, type CloudPose } from './cloudModel.ts';

type Props = {
  mood: CloudMood;
  pose?: CloudPose;
  item?: CloudItem;
  size: number;
  ground: CloudGround;
  host?: 'perch' | 'peek' | 'free';
  accessibilityLabel?: string;
};

export function CloudSlot({ mood, pose, item, size, ground, host = 'free', accessibilityLabel }: Props) {
  const { mode, room } = useLook();
  const still = stillFor({ mode, room, ground, mood, pose: pose ?? (host === 'free' ? 'sit' : host) });
  if (!still) return null;
  const drawing = <CloudStill mood={still.mood} pose={still.pose} item={item} size={size} colours={cloudColours} />;
  const label = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessible: false, 'aria-hidden': true };
  if (host === 'peek') {
    const box = peekBox(size);
    return <View {...label} style={{ width: box.width, height: box.height, overflow: 'hidden', alignSelf: 'flex-start' }}>{drawing}</View>;
  }
  return <View {...label} style={{ width: size, height: size }}>{drawing}</View>;
}
