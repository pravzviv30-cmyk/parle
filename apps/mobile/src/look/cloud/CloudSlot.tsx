/**
 * The one way a screen draws Cloud (stage 6, S2). The host declares the ground
 * it draws on; the model decides whether Cloud may sit there (never on a dark
 * ground, MF) and which still to draw, in Cloud's one set of colours.
 * Decorative unless a label is given. A host that places Cloud (centred, pulled
 * onto the next block) passes that wrapper's style as `frame`, never a View of its
 * own, so a refused Cloud leaves no empty wrapper and no gap (push review, MF).
 * S10 swaps the still for cloud.riv behind these props.
 */
import { View, type StyleProp, type ViewStyle } from 'react-native';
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
  /** The host's placement around Cloud, drawn only when Cloud is. */
  frame?: StyleProp<ViewStyle>;
};

export function CloudSlot({ mood, pose, item, size, ground, host = 'free', accessibilityLabel, frame }: Props) {
  const { mode, room } = useLook();
  const still = stillFor({ mode, room, ground, mood, pose: pose ?? (host === 'free' ? 'sit' : host) });
  if (!still) return null;
  const drawing = <CloudStill mood={still.mood} pose={still.pose} item={item} size={size} colours={cloudColours} />;
  const label = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessible: false, 'aria-hidden': true };
  const box = host === 'peek' ? peekBox(size) : null;
  const slot = box
    ? <View {...label} style={{ width: box.width, height: box.height, overflow: 'hidden', alignSelf: 'flex-start' }}>{drawing}</View>
    : <View {...label} style={{ width: size, height: size }}>{drawing}</View>;
  return frame ? <View style={frame}>{slot}</View> : slot;
}
