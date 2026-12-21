/**
 * A chip and a pill (theme.css .chip, .chips .chip, .chip.on, .pill, .pill.lk,
 * .pill.w; stage 6, S3; Holo's outline since MF). A chip with `onPress` is a
 * control, 44 high, and says whether it is chosen; without it, a chip is a word
 * on the page. Its colours are chipShape's (partModel.ts). A pill is a small
 * badge and never a control.
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { OkMark } from '../marks/Marks.tsx';
import { lookHeights, lookLines, lookRadii } from '../tokens.ts';
import { chipShape } from './partModel.ts';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

export function Chip({ label, said, lang, on, onSun, sun, onPress, disabled }: {
  label: string; /** What a screen reader says when the words alone don't name the thing acted on. */ said?: string;
  /** "fr" for a French phrase, so a screen reader says it in French. */ lang?: 'fr';
  /** Chosen (.chip.on): the selected fill and a tick. */ on?: boolean; /** On a sun card the chip takes the card's ink. */ onSun?: boolean;
  /** A sun chip (the board's phrases on a plain card); its words are ink on accent. */ sun?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const { colours: c } = useLook();
  const shape = chipShape(sun ? 'sun' : onSun ? 'onSun' : 'plain', !!on, c);
  const surface = {
    backgroundColor: shape.fill, borderRadius: lookRadii.pill, paddingVertical: 8, paddingHorizontal: 14,
    alignSelf: 'flex-start' as const, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4,
    borderWidth: lookLines.outline, borderColor: shape.outline, minHeight: onPress ? lookHeights.target : undefined,
  };
  const words = <>
    {shape.tick ? <OkMark size={14} colour={shape.tick} /> : null}
    <Text accessibilityLanguage={lang === 'fr' ? 'fr-FR' : undefined} style={[lookText().bold('small'), { color: shape.ink }]}>{label}</Text>
  </>;
  if (!onPress) return <View style={surface}>{words}</View>;
  return <Tap choice label={said ?? label} onPress={onPress} disabled={disabled} checked={on} state={{ selected: !!on }} surface={surface}>{words}</Tap>;
}

export function Pill({ label, tone = 'sun', leading }: { label: string; tone?: 'sun' | 'lock' | 'surface'; leading?: ReactNode }) {
  const { colours: c } = useLook();
  const ground = tone === 'sun' ? c.sun : tone === 'lock' ? c.quiet : c.surface;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: ground,
    borderRadius: lookRadii.pill, paddingVertical: 4, paddingHorizontal: 10 }}>
    {leading}
    <Text style={[lookText().bold('small'), { color: tone === 'sun' ? c.inkOnAccent : c.ink }]}>{label}</Text>
  </View>;
}
