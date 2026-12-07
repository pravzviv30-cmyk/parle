/**
 * Asking before a step (layout.tsx ConfirmSheet's weights): cancel is the
 * filled button, confirm is quiet; an irreversible confirm is the danger link.
 */
import { Text } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { FilledButton, LinkButton, QuietButton } from './Buttons.tsx';
import { Sheet } from './Sheet.tsx';
import { lookText } from './text.ts';

export function ConfirmSheet({ open, title, body, cancelLabel, confirmLabel, busyLabel, onCancel, onConfirm, irreversible, busy }: {
  open: boolean; title: string; body: string; cancelLabel: string; confirmLabel: string; busyLabel?: string;
  onCancel: () => void; onConfirm: () => void; irreversible?: boolean; busy?: boolean;
}) {
  const { theme, colours: c } = useLook();
  const confirm = busy ? (busyLabel ?? confirmLabel) : confirmLabel;
  return <Sheet open={open} onClose={busy ? () => {} : onCancel} title={title}>
    <Text style={[lookText(theme).body(16), { color: c.ink }]}>{body}</Text>
    <FilledButton label={cancelLabel} onPress={onCancel} waiting={busy} />
    {irreversible ? <LinkButton danger label={confirm} onPress={onConfirm} disabled={busy} /> : <QuietButton label={confirm} onPress={onConfirm} disabled={busy} />}
  </Sheet>;
}
