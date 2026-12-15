/**
 * A chip and a pill (theme.css .chip, .chips .chip, .chip.on, .pill, .pill.lk,
 * .pill.w; stage 6, S3). A chip with `onPress` is a control, 44 high, and says
 * whether it is chosen; without it, a chip is a word on the page. A pill is a
 * small badge and never a control.
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookLines, lookRadii } from '../tokens.ts';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

export function Chip({ label, lang, on, onSun, sun, onPress }: {
  label: string; /** "fr" for a French phrase, so a screen reader says it in French. */ lang?: 'fr';
  /** Chosen (.chip.on): an ink outline. */ on?: boolean; /** On a sun card the chip takes the surface. */ onSun?: boolean;
  /** A sun chip (the board's phrases on a plain card); its words are ink on accent. */ sun?: boolean;
  onPress?: () => void;
}) {
  const { theme, colours: c } = useLook();
  const surface = {
    backgroundColor: sun ? c.sun : c.surface, borderRadius: lookRadii.pill, paddingVertical: 8, paddingHorizontal: 14,
    alignSelf: 'flex-start' as const, justifyContent: 'center' as const,
    borderWidth: on ? lookLines.field : 0, borderColor: c.ink, minHeight: onPress ? lookHeights.target : undefined,
  };
  const words = <Text accessibilityLanguage={lang === 'fr' ? 'fr-FR' : undefined} style={[lookText(theme).bold(14), { color: sun ? c.inkOnAccent : c.ink }]}>{label}</Text>;
  if (!onPress) return <View style={surface}>{words}</View>;
  return <Tap label={label} onPress={onPress} checked={on} state={{ selected: !!on }} surface={surface}>{words}</Tap>;
}

export function Pill({ label, tone = 'sun', leading }: { label: string; tone?: 'sun' | 'lock' | 'surface'; leading?: ReactNode }) {
  const { theme, colours: c } = useLook();
  const ground = tone === 'sun' ? c.sun : tone === 'lock' ? c.quiet : c.surface;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: ground,
    borderRadius: lookRadii.pill, paddingVertical: 4, paddingHorizontal: 10 }}>
    {leading}
    <Text style={[lookText(theme).bold(13), { color: tone === 'sun' ? c.inkOnAccent : c.ink }]}>{label}</Text>
  </View>;
}
