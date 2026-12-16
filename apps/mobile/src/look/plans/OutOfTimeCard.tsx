/**
 * Out of time, drawn (stage 6 S7b): the heading, the state's own title and
 * message, Cloud, and the quiet way on. The filled one is the host page's
 * primary (`look.primary`), so a page keeps one filled button (P4). Offered to
 * S3b (Today, Speak) and S4 (the room's sheet) to render.
 */
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Card } from '../parts/Card.tsx';
import { QuietButton } from '../parts/Buttons.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import type { OutOfTimeAct, OutOfTimeLook } from './outOfTimeLook.ts';

export function OutOfTimeCard({ look, onAct }: { look: OutOfTimeLook; onAct: (act: OutOfTimeAct) => void }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  return <Card>
    <View style={{ alignItems: 'center' }}>
      <CloudSlot mood={look.cloud.mood} pose={look.cloud.pose} ground="surface" size={120} />
    </View>
    <Text accessibilityRole="header" style={[t.display(24), { color: c.ink }]}>{look.heading}</Text>
    <Text style={[t.bold(16), { color: c.ink }]}>{look.title}</Text>
    <Text style={[t.body(16), { color: c.muted }]}>{look.message}</Text>
    <QuietButton onQuiet label={look.quiet.label} onPress={() => onAct(look.quiet.act)} />
  </Card>;
}
