/**
 * Learning preferences in the new look (stage 6 S7b): the old screen's rows and
 * values, Cloud speaking, sitting. The correction row opens Corrections, the
 * one editor of that level; the other choices keep their sheets. Plain back (P6).
 */
import { useState } from 'react';
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { useLearningPreferencesLookData } from '../../settings/useSettingsPagesLookData.ts';
import { GOAL_CHOICES } from '../../game/profileStatsView.ts';
import { DAILY_GOAL_ROW } from '../../profile/dailyGoal.ts';
import { STATED_LEVEL_FOOTER, STATED_LEVEL_OPTIONS } from '../../profile/practicePreferences.ts';
import { GOAL_FOOTER, GOAL_OPTIONS, GOAL_SHEET_TITLE, STARTING_POINT_SHEET_TITLE } from '../../settings/profileView.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Option } from '../parts/Option.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { CloudFoot, Line, SettingsSections, useOpenRoute } from './SettingsView.tsx';
import { learningPreferencesState, type SettingsTarget, type SwitchKey } from './settingsLookModel.ts';

type PrefsSheet = 'none' | 'dailyGoal' | 'goal' | 'startingPoint';

export function LearningPreferencesView() {
  const back = useBackToHome();
  const route = useOpenRoute();
  const data = useLearningPreferencesLookData();
  const [sheet, setSheet] = useState<PrefsSheet>('none');
  const open = (target: SettingsTarget) => {
    if (route(target)) return;
    if (target === 'dailyGoal' || target === 'goal' || target === 'startingPoint') setSheet(target);
  };
  return <LearningPreferencesBody state={learningPreferencesState(data.input)} sheet={sheet} picked={{ daily: data.daily, goal: data.goal, stated: data.stated }}
    actions={{ back, open, flip: data.flip, close: () => setSheet('none'),
      chooseDaily: data.chooseDaily, chooseGoal: data.chooseGoal, chooseStated: data.chooseStated }} />;
}

type Picked = { daily: string; goal: unknown; stated: unknown };
export type LearningPreferencesActions = {
  back: () => void; open: (t: SettingsTarget) => void; flip: (k: SwitchKey, next: boolean) => void; close: () => void;
  chooseDaily: (minutes: never) => void; chooseGoal: (key: never) => void; chooseStated: (key: never) => void;
};

export function LearningPreferencesBody({ state, sheet, picked, actions }: {
  state: ReturnType<typeof learningPreferencesState>; sheet: PrefsSheet; picked: Picked; actions: LearningPreferencesActions;
}) {
  return <>
    <Page header={<ScreenHeader title={state.title} onBack={actions.back} />}>
      <Line>{state.intro}</Line>
      <SettingsSections sections={state.sections} onOpen={actions.open} onFlip={actions.flip} />
      <CloudFoot cloud={state.cloud} />
    </Page>
    <Sheet open={sheet === 'dailyGoal'} onClose={actions.close} title={DAILY_GOAL_ROW}>
      {GOAL_CHOICES.map((c) => <Option key={c.key} label={c.title} detail={c.detail} chosen={picked.daily === c.key} onPress={() => actions.chooseDaily(c.minutes as never)} />)}
    </Sheet>
    <Sheet open={sheet === 'goal'} onClose={actions.close} title={GOAL_SHEET_TITLE}>
      <Line>{GOAL_FOOTER}</Line>
      {GOAL_OPTIONS.map((o) => <Option key={o.title} label={o.title} chosen={picked.goal === o.key} onPress={() => actions.chooseGoal(o.key as never)} />)}
    </Sheet>
    <Sheet open={sheet === 'startingPoint'} onClose={actions.close} title={STARTING_POINT_SHEET_TITLE}>
      <Line>{STATED_LEVEL_FOOTER}</Line>
      {STATED_LEVEL_OPTIONS.map((o) => <Option key={o.key} label={o.title} chosen={picked.stated === o.key} onPress={() => actions.chooseStated(o.key as never)} />)}
    </Sheet>
  </>;
}
