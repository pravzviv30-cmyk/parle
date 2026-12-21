/** The four buttons (MIX.md .pl, .pl.q, .lnk; theme.css .btn.wait, .lnk.dng, .rnd), Holo's pills since MF. */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookLines, lookRadii } from '../tokens.ts';
import { pillShape } from './partModel.ts';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

/** The one filled button. A view never draws it; the page, a sheet or the lead card does. */
export function FilledButton({ label, onPress, waiting, waitingLabel, onLead, disabled }: {
  label: string; onPress: () => void; waiting?: boolean; waitingLabel?: string; disabled?: boolean;
  /** Only the lead card sets this: the colour card's ink pill (leadButton in partModel.ts). */
  onLead?: boolean;
}) {
  const { colours: c } = useLook();
  const shape = pillShape(waiting || disabled ? 'waiting' : 'filled', !!onLead, c);
  const words = waiting && waitingLabel ? waitingLabel : label;
  return <Tap label={words} state={{ busy: !!waiting }} disabled={waiting || disabled} onPress={onPress}
    surface={{ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, paddingHorizontal: 24, alignSelf: 'stretch',
      alignItems: 'center', justifyContent: 'center', backgroundColor: shape.fill, borderWidth: lookLines.outline, borderColor: shape.outline }}>
    <Text style={[lookText().bold('body'), { color: shape.ink, textAlign: 'center' }]}>{words}</Text>
  </Tap>;
}

/** The outlined pill: 2 points of ink, or of the card's ink on a colour card. */
export function QuietButton({ label, onPress, onLead, disabled }: { label: string; onPress: () => void; /** On a colour card the outline and words take the card's ink. */ onLead?: boolean; disabled?: boolean }) {
  const { colours: c } = useLook();
  const shape = pillShape('outlined', !!onLead, c);
  return <Tap label={label} onPress={onPress} disabled={disabled}
    surface={{ minHeight: lookHeights.quiet, borderRadius: lookRadii.pill, paddingHorizontal: 24, alignSelf: 'stretch',
      alignItems: 'center', justifyContent: 'center', backgroundColor: shape.fill,
      borderWidth: lookLines.outline, borderColor: disabled ? c.muted : shape.outline }}>
    <Text style={[lookText().bold('body'), { color: disabled ? c.muted : shape.ink, textAlign: 'center' }]}>{label}</Text>
  </Tap>;
}

/** A link: ExtraBold, underlined 2 points thick and 4 below its words (RN text has neither, so a border draws it). */
export function LinkButton({ label, onPress, danger, disabled, onLead }: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean;
  /** On the lead card the link takes the lead's ink, as its words do. */ onLead?: boolean }) {
  const { colours: c } = useLook();
  const t = lookText();
  const ink = disabled ? c.muted : danger ? c.error : onLead ? c.inkOnAccent : c.ink;
  return <Tap label={label} onPress={onPress} disabled={disabled}
    surface={{ minHeight: lookHeights.target, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ borderBottomWidth: lookLines.outline, paddingBottom: 4, borderColor: ink }}>
      <Text style={[t.strong('body'), { color: ink, textAlign: 'center' }]}>{label}</Text>
    </View>
  </Tap>;
}

/** A round icon-only button. The label is required: it is all a screen reader hears (R4). */
export function IconButton({ label, onPress, icon }: { label: string; onPress: () => void; icon: ReactNode }) {
  const { colours: c } = useLook();
  return <Tap tile label={label} onPress={onPress} hitSlop={4}
    surface={{ width: lookHeights.target, height: lookHeights.target, borderRadius: lookRadii.pill,
      backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
    {icon}
  </Tap>;
}
