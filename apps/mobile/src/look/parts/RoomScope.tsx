/** The room is dark in both themes, with its own light status bar (audit L1). */
import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ModeScope } from '../../main/bTheme.tsx';

export function RoomScope({ children }: { children: ReactNode }) {
  return <ModeScope mode="dark">
    <StatusBar style="light" />
    {children}
  </ModeScope>;
}
