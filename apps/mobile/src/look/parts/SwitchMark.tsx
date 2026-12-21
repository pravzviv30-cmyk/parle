/**
 * The picture of a switch (board M4 .sx, stage 6 step 4): 54 by 32, a 2 px ink
 * outline. Off, an ink knob at the start; on, an ink fill with the knob at the
 * end (partModel switchLook). It draws only: the row that holds it is the one
 * control, with the switch role and its state (ListRow switchOn), so there is
 * nothing here to focus, press or announce.
 */
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookLines } from '../tokens.ts';
import { switchLook } from './partModel.ts';

const TRACK = { width: 54, height: 32 } as const;
const KNOB = 20;

export function SwitchMark({ on }: { on: boolean }) {
  const { colours: c } = useLook();
  const s = switchLook(on, c);
  return <View aria-hidden accessible={false} pointerEvents="none" style={{
    width: TRACK.width, height: TRACK.height, borderRadius: TRACK.height / 2, borderWidth: lookLines.outline, borderColor: s.outline,
    backgroundColor: s.fill, paddingHorizontal: (TRACK.height - 2 * lookLines.outline - KNOB) / 2, justifyContent: 'center',
    alignItems: s.end ? 'flex-end' : 'flex-start',
  }}>
    <View style={{ width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: s.knob }} />
  </View>;
}
