/**
 * How your tutor corrects you, in the new look (stage 6 S7b): the only
 * correction editor here. Three Options from `tutor/strictness.ts`, the stored
 * one chosen, a refused save under them; Cloud speaking, sitting. Plain back (P6).
 */
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { useCorrectionsLookData } from '../../settings/useSettingsPagesLookData.ts';
import type { Strictness } from '../../tutor/strictness.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Option } from '../parts/Option.tsx';
import { CloudFoot, Line, Trouble } from './SettingsView.tsx';
import { correctionsState } from './settingsLookModel.ts';

export function CorrectionsView() {
  const back = useBackToHome();
  const data = useCorrectionsLookData();
  return <CorrectionsBody state={correctionsState(data.stored, data.trouble)} actions={{ back, choose: data.choose }} />;
}

export function CorrectionsBody({ state, actions }: { state: ReturnType<typeof correctionsState>; actions: { back: () => void; choose: (v: Strictness) => void } }) {
  return <Page header={<ScreenHeader title={state.title} onBack={actions.back} />}>
    <Line>{state.line}</Line>
    {state.options.map((o) => <Option key={o.value} label={o.label} detail={o.detail} chosen={o.chosen} onPress={() => actions.choose(o.value)} />)}
    {state.trouble ? <Trouble>{state.trouble}</Trouble> : null}
    <CloudFoot cloud={state.cloud} />
  </Page>;
}
