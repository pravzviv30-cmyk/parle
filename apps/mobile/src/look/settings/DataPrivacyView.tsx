/**
 * Data and privacy in the new look (stage 6 S7b): the old Settings group's rows
 * as a page, Cloud calm, sitting. The data-use row opens the Policy route (N6);
 * Download your data asks for the password again in a sheet. Plain back (P6).
 */
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { useDataPrivacyLookData } from '../../settings/useSettingsPagesLookData.ts';
import { DOWNLOAD_ROW } from '../../settings/sections.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { Field } from '../parts/Field.tsx';
import { QuietButton } from '../parts/Buttons.tsx';
import { CloudFoot, Line, SettingsSections, Trouble, useOpenRoute } from './SettingsView.tsx';
import { dataPrivacyState, type SettingsTarget, type SwitchKey } from './settingsLookModel.ts';

export function DataPrivacyView() {
  const back = useBackToHome();
  const route = useOpenRoute();
  const data = useDataPrivacyLookData();
  return <DataPrivacyBody state={dataPrivacyState(data.input)} download={data.download}
    actions={{ back, flip: data.flip, open: (t) => { if (!route(t) && t === 'download') data.download.ask(); } }} />;
}

export type DownloadSheet = {
  open: boolean; hasPassword: boolean; password: string; setPassword: (v: string) => void; busy: boolean; trouble: string | null;
  provider: string; verify: () => void; close: () => void;
};

export function DataPrivacyBody({ state, download: d, actions }: {
  state: ReturnType<typeof dataPrivacyState>; download: DownloadSheet;
  actions: { back: () => void; open: (t: SettingsTarget) => void; flip: (k: SwitchKey, next: boolean) => void };
}) {
  const ready = !d.busy && (!d.hasPassword || d.password.length > 0);
  return <>
    <Page header={<ScreenHeader title={state.title} onBack={actions.back} />}>
      <SettingsSections sections={state.sections} onOpen={actions.open} onFlip={actions.flip} />
      <CloudFoot cloud={state.cloud} />
    </Page>
    <Sheet open={d.open} onClose={d.close} title={DOWNLOAD_ROW}
      primary={ready || d.busy ? { label: 'Verify and download', onPress: d.verify, waiting: d.busy, waitingLabel: 'Preparing…' } : undefined}>
      <Line>Confirm it is you before downloading your account and learning data.</Line>
      {d.hasPassword
        ? <Field label="Confirm with your password" value={d.password} onChangeText={d.setPassword} placeholder="Your password" secureTextEntry autoComplete="current-password" error={d.trouble ?? undefined} />
        : <Line>{`${d.provider} will ask you to sign in again.`}</Line>}
      {!d.hasPassword && d.trouble ? <Trouble>{d.trouble}</Trouble> : null}
      <QuietButton label="Cancel" onPress={d.close} />
    </Sheet>
  </>;
}
