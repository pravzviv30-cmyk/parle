/**
 * A tile (theme.css .tile, .tile.col, .tile.a, .tile.q; stage 6, S3): a
 * tappable square of the page, 64 high at least, in the surface, one of the
 * three accents (MF) or the quiet colour. `column` stacks its icon over its words (.tile.col).
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookRadii } from '../tokens.ts';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

export function Tile({ title, detail, icon, tone = 'surface', column, lang, onPress }: {
  title: string; detail?: string; /** A mark, drawn aria-hidden by the view. */ icon?: ReactNode;
  tone?: 'surface' | 'sun' | 'second' | 'third' | 'quiet'; column?: boolean; /** "fr" when the title is French. */ lang?: 'fr'; onPress: () => void;
}) {
  const { colours: c } = useLook();
  const t = lookText();
  const accent = tone === 'sun' || tone === 'second' || tone === 'third';
  const ground = accent ? c[tone] : tone === 'quiet' ? c.quiet : c.surface;
  const ink = accent ? c.inkOnAccent : c.ink;
  const sub = tone === 'surface' ? c.muted : ink;
  return <Tap tile label={[title, detail].filter(Boolean).join(', ')} onPress={onPress} surface={{
    backgroundColor: ground, borderRadius: lookRadii.tileCard, minHeight: lookHeights.tile,
    flexDirection: column ? 'column' : 'row', alignItems: column ? 'flex-start' : 'center', gap: column ? 6 : 10,
    paddingVertical: column ? 12 : 10, paddingHorizontal: 12 }}>
    {icon}
    <View style={column ? undefined : { flex: 1 }}>
      <Text accessibilityLanguage={lang === 'fr' ? 'fr-FR' : undefined} style={[t.bold('small'), { color: ink }]}>{title}</Text>
      {detail ? <Text style={[t.body('small'), { color: sub }]}>{detail}</Text> : null}
    </View>
  </Tap>;
}
