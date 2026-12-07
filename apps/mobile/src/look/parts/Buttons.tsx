/** The four buttons (theme.css .btn, .btn.q, .btn.wait, .lnk, .lnk.dng, .rnd). */
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookHeights, lookRadii } from '../tokens.ts';
import { lookText } from './text.ts';

/** The one filled button. A view never draws it; the page, a sheet or the lead card does. */
export function FilledButton({ label, onPress, waiting, waitingLabel, fill, ink }: {
  label: string; onPress: () => void; waiting?: boolean; waitingLabel?: string;
  /** Only the lead card in Corail sets these (ink with on-ink words). */
  fill?: string; ink?: string;
}) {
  const { theme, colours: c } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={waiting && waitingLabel ? waitingLabel : label}
    accessibilityState={{ disabled: !!waiting, busy: !!waiting }} disabled={waiting} onPress={onPress}
    style={({ pressed }) => ({ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, paddingHorizontal: 24, alignSelf: 'stretch',
      alignItems: 'center', justifyContent: 'center', backgroundColor: waiting ? c.quiet : fill ?? c.action, opacity: pressed ? 0.85 : 1 })}>
    <Text style={[lookText(theme).bold(18), { color: waiting ? c.muted : ink ?? c.onAction, textAlign: 'center' }]}>{waiting && waitingLabel ? waitingLabel : label}</Text>
  </Pressable>;
}

export function QuietButton({ label, onPress, onQuiet }: { label: string; onPress: () => void; /** On a surface (a card, a white sheet) the quiet button takes the quiet tint. */ onQuiet?: boolean }) {
  const { theme, colours: c } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => ({ minHeight: lookHeights.quiet, borderRadius: lookRadii.pill, paddingHorizontal: 24, alignSelf: 'stretch',
      alignItems: 'center', justifyContent: 'center', backgroundColor: onQuiet ? c.quiet : c.surface, opacity: pressed ? 0.85 : 1 })}>
    <Text style={[lookText(theme).bold(16), { color: c.ink, textAlign: 'center' }]}>{label}</Text>
  </Pressable>;
}

export function LinkButton({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  const { theme, colours: c } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => ({ minHeight: lookHeights.target, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
    <Text style={[lookText(theme).bold(16), { color: danger ? c.error : c.ink, textAlign: 'center' }]}>{label}</Text>
  </Pressable>;
}

/** A round icon-only button. The label is required: it is all a screen reader hears (R4). */
export function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const { colours: c } = useLook();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
    style={({ pressed }) => ({ width: lookHeights.target, height: lookHeights.target, borderRadius: lookRadii.pill,
      backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
    {children}
  </Pressable>;
}
