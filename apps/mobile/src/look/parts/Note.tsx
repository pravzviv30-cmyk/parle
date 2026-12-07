/** A note (theme.css .note): the quiet colour; `bad` is the surface with an error outline. */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookLines, lookRadii } from '../tokens.ts';
import { lookText } from './text.ts';

export function Note({ children, bad, leading }: { children: string; bad?: boolean; leading?: ReactNode }) {
  const { theme, colours: c } = useLook();
  return <View accessibilityRole={bad ? 'alert' : undefined} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start',
    backgroundColor: bad ? c.surface : c.quiet, borderRadius: lookRadii.note, borderWidth: bad ? lookLines.error : 0, borderColor: c.error,
    paddingVertical: 12, paddingHorizontal: 14 }}>
    {leading}
    <Text style={[lookText(theme).body(14), { color: c.ink, flex: 1 }]}>{children}</Text>
  </View>;
}
