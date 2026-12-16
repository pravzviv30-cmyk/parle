/** The four buttons (theme.css .btn, .btn.q, .btn.wait, .lnk, .lnk.dng, .rnd). */
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookRadii } from '../tokens.ts';
import { Tap } from './Tap.tsx';
import { lookText } from './text.ts';

/** The one filled button. A view never draws it; the page, a sheet or the lead card does. */
export function FilledButton({ label, onPress, waiting, waitingLabel, fill, ink }: {
  label: string; onPress: () => void; waiting?: boolean; waitingLabel?: string;
  /** Only the lead card sets these (leadButton in partModel.ts). */
  fill?: string; ink?: string;
}) {
  const { theme, colours: c } = useLook();
  const words = waiting && waitingLabel ? waitingLabel : label;
  return <Tap label={words} state={{ busy: !!waiting }} disabled={waiting} onPress={onPress}
    surface={{ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, paddingHorizontal: 24, alignSelf: 'stretch',
      alignItems: 'center', justifyContent: 'center', backgroundColor: waiting ? c.quiet : fill ?? c.action }}>
    <Text style={[lookText(theme).bold(18), { color: waiting ? c.muted : ink ?? c.onAction, textAlign: 'center' }]}>{words}</Text>
  </Tap>;
}

export function QuietButton({ label, onPress, onQuiet, disabled }: { label: string; onPress: () => void; /** On a surface (a card, a white sheet) the quiet button takes the quiet colour. */ onQuiet?: boolean; disabled?: boolean }) {
  const { theme, colours: c } = useLook();
  return <Tap label={label} onPress={onPress} disabled={disabled}
    surface={{ minHeight: lookHeights.quiet, borderRadius: lookRadii.pill, paddingHorizontal: 24, alignSelf: 'stretch',
      alignItems: 'center', justifyContent: 'center', backgroundColor: onQuiet ? c.quiet : c.surface }}>
    <Text style={[lookText(theme).bold(16), { color: disabled ? c.muted : c.ink, textAlign: 'center' }]}>{label}</Text>
  </Tap>;
}

export function LinkButton({ label, onPress, danger, disabled, onLead }: { label: string; onPress: () => void; danger?: boolean; disabled?: boolean;
  /** On the lead card the link takes the lead's ink, as its words do. */ onLead?: boolean }) {
  const { theme, colours: c } = useLook();
  return <Tap label={label} onPress={onPress} disabled={disabled}
    surface={{ minHeight: lookHeights.target, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
    <Text style={[lookText(theme).bold(16), { color: disabled ? c.muted : danger ? c.error : onLead ? c.inkOnAccent : c.ink, textAlign: 'center' }]}>{label}</Text>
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
