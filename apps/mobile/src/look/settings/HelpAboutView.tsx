/**
 * Help and about in the new look (stage 6 S7b): the old Settings group's rows
 * as a page. Policy, Terms and the tutor guide open their routes (N6); Help and
 * feedback opens its sheet with Cloud listening on a perch. Plain back (P6).
 */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { useHelpAboutLookData } from '../../settings/useSettingsPagesLookData.ts';
import type { HelpSheetView } from '../../settings/helpSheet.ts';
import { Acknowledgements } from '../../legal/Acknowledgements.tsx';
import { PinLight, useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { CloudFoot, Line, SettingsSections, Trouble, useOpenRoute } from './SettingsView.tsx';
import { helpAboutState, type SettingsTarget } from './settingsLookModel.ts';

export function HelpAboutView() {
  const back = useBackToHome();
  const route = useOpenRoute();
  const data = useHelpAboutLookData();
  // No route holds the acknowledgements; they open in place, as in the old Settings.
  const [credits, setCredits] = useState(false);
  if (credits) return <PinLight><Acknowledgements onBack={() => setCredits(false)} /></PinLight>;
  return <HelpAboutBody state={helpAboutState(data.input)} help={data.help}
    actions={{ back, open: (t) => { if (route(t)) return; if (t === 'help') data.help.show(); if (t === 'acknowledgements') setCredits(true); } }} />;
}

export type HelpSheetState = { open: boolean; trouble: string | null; view: HelpSheetView | null; close: () => void; write: () => void };

export function HelpAboutBody({ state, help, actions }: {
  state: ReturnType<typeof helpAboutState>; help: HelpSheetState; actions: { back: () => void; open: (t: SettingsTarget) => void };
}) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const v = help.view;
  return <>
    <Page header={<ScreenHeader title={state.title} onBack={actions.back} />}>
      <SettingsSections sections={state.sections} onOpen={actions.open} onFlip={() => {}} />
      <CloudFoot cloud={state.cloud} />
    </Page>
    {v ? <Sheet open={help.open} onClose={help.close} title={v.title} primary={{ label: v.write.action, onPress: help.write }}>
      <View style={{ alignItems: 'center' }}><CloudSlot mood={state.helpCloud.mood} pose={state.helpCloud.pose} ground="ground" host="perch" size={80} /></View>
      {v.answers.map((a) => <View key={a.heading} style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={[t.bold(16), { color: c.ink }]}>{a.heading}</Text>
        {a.lines.map((l) => <Line key={l}>{l}</Line>)}
      </View>)}
      <Text accessibilityRole="header" style={[t.bold(16), { color: c.ink }]}>{v.write.heading}</Text>
      <Line>{v.write.line}</Line>
      <Text selectable style={[t.body(16), { color: c.ink }]}>{v.write.address}</Text>
      {help.trouble ? <Trouble>{help.trouble}</Trouble> : null}
    </Sheet> : null}
  </>;
}
