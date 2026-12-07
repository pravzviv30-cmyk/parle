/** The screen header (theme.css .hd): a plain back chevron, a title, an optional trailing node. No parent's name (P6). */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { BackMark } from '../marks/Marks.tsx';
import { lookHeights } from '../tokens.ts';
import { IconButton } from './Buttons.tsx';
import { lookText } from './text.ts';

export function ScreenHeader({ title, onBack, trailing }: { title?: string; onBack?: () => void; trailing?: ReactNode }) {
  const { theme, colours: c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: lookHeights.target + 4 }}>
    {onBack ? <IconButton label="Back" onPress={onBack} icon={<BackMark size={24} />} /> : null}
    {title ? <Text accessibilityRole="header" numberOfLines={2} style={[lookText(theme).display(24), { color: c.ink, flex: 1 }]}>{title}</Text>
      : <View style={{ flex: 1 }} />}
    {trailing}
  </View>;
}
