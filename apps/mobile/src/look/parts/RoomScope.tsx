/** The room is the near-black stage in both modes, with its own light status bar (audit L1; MF). */
import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ModeScope, RoomOn } from '../../main/bTheme.tsx';

export function RoomScope({ children }: { children: ReactNode }) {
  return <ModeScope mode="dark">
    <RoomOn>
      <StatusBar style="light" />
      {children}
    </RoomOn>
  </ModeScope>;
}
