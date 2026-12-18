/**
 * Out of time, drawn (stage 6 S7b): the heading, the state's own title and
 * message, Cloud, and the quiet way on. The filled one is the host page's
 * primary (`look.primary`), so a page keeps one filled button (P4). Offered to
 * S3b (Today, Speak) and S4 (the room's sheet) to render.
 */
import { Text } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Card } from '../parts/Card.tsx';
import { QuietButton } from '../parts/Buttons.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import type { OutOfTimeAct, OutOfTimeLook } from './outOfTimeLook.ts';

export function OutOfTimeCard({ look, onAct }: { look: OutOfTimeLook; onAct: (act: OutOfTimeAct) => void }) {
  const { colours: c } = useLook();
  const t = lookText();
  return <Card>
    <CloudSlot mood={look.cloud.mood} pose={look.cloud.pose} ground="surface" size={120} frame={{ alignItems: 'center' }} />
    <Text accessibilityRole="header" style={[t.display('title3'), { color: c.ink }]}>{look.heading}</Text>
    <Text style={[t.bold('body'), { color: c.ink }]}>{look.title}</Text>
    <Text style={[t.body('body'), { color: c.muted }]}>{look.message}</Text>
    <QuietButton label={look.quiet.label} onPress={() => onAct(look.quiet.act)} />
  </Card>;
}
