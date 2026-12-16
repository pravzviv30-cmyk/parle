/**
 * Settings in the new look (stage 6 S7b; board Account "Settings"). A calm
 * grouped list with no filled button (P4): the Plan group in sun with Cloud
 * winking on its perch, Practice behind one Learning preferences row, the
 * reminder rows and their sheet, Appearance, the two pages Data and privacy and
 * Help and about, the account with Sign out last, and Delete account alone at
 * the bottom. The container `settings/useSettingsLookData.ts` reads and writes
 * through what the old Settings uses; `settingsLookModel.ts` decides the rows.
 * `SettingsSections` is the list the other S7b pages draw too.
 */
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { toTab, type TabbingNav } from '../../nav/leave.ts';
import { useLook } from '../../main/bTheme.tsx';
import { SwitchKnob } from '../../settings/SwitchKnob.tsx';
import { DISPLAY_OPTIONS, THEME_OPTIONS } from '../../settings/displayModel.ts';
import { DISPLAY_ROW, DISPLAY_SUB, THEME_ROW, THEME_SUB } from '../../settings/sections.ts';
import { SIGN_OUT_CONFIRM } from '../../settings/signOutConfirm.ts';
import { TALK_DAYS_COPY, type ReminderMode } from '../../reminders/reminder.ts';
import { TalkDayChips } from '../../reminders/TalkDayChips.tsx';
import { useSettingsLookData, type SettingsLook } from '../../settings/useSettingsLookData.ts';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card } from '../parts/Card.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Option } from '../parts/Option.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { Field } from '../parts/Field.tsx';
import { QuietButton } from '../parts/Buttons.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { GoMark } from '../marks/Marks.tsx';
import { reminderSheet, settingsState, SETTINGS_TITLE, type Cloud, type SettingsLookState, type SettingsSection, type SettingsTarget, type SwitchKey } from './settingsLookModel.ts';

type Nav = TabbingNav & { navigate: (screen: string, params?: object) => void };
const ROUTES = new Set<SettingsTarget>(['LearningPreferences', 'Corrections', 'DataPrivacy', 'HelpAbout', 'DeleteAccount', 'Subscription', 'Policy', 'Terms', 'TutorIntro', 'TutorMemory', 'Conversations']);

/** Opens a row's route, or the practice tab; false when the target is the page's own. */
export function useOpenRoute(): (target: SettingsTarget) => boolean {
  const nav = useNavigation<Nav>();
  return (target) => {
    if (target === 'practice') { toTab(nav, 'Practice'); return true; }
    if (!ROUTES.has(target)) return false;
    nav.navigate(target);
    return true;
  };
}

export function SettingsView({ onSignOut }: { onSignOut: () => void }) {
  const back = useBackToHome();
  const route = useOpenRoute();
  const data = useSettingsLookData(onSignOut);
  const [sheet, setSheet] = useState<Sheet>('none');
  const [draft, setDraft] = useState<ReminderMode>(data.reminderMode);
  const [name, setName] = useState('');
  const open = (target: SettingsTarget) => {
    if (route(target)) return;
    switch (target) {
      case 'name': setName(data.name); setSheet('name'); return;
      case 'signOut': data.signOut.ask(); return;
      case 'reminderTime': setDraft(data.reminderMode); data.clearReminderTrouble(); setSheet('reminderTime'); return;
      case 'talkDays': data.talkDays.open(); setSheet('talkDays'); return;
      case 'display': setSheet('display'); return;
      case 'theme': setSheet('theme'); return;
      default: data.open(target);
    }
  };
  return <SettingsBody state={settingsState(data.input)} look={data} sheet={sheet} draft={draft} name={name}
    actions={{ back, open, flip: data.flip, close: () => setSheet('none'), pick: setDraft, rename: setName,
      save: () => { void data.chooseReminderTime(draft).then((ok) => { if (ok) setSheet('none'); }); } }} />;
}

export type Sheet = 'none' | 'name' | 'reminderTime' | 'talkDays' | 'display' | 'theme';
export type SettingsActions = {
  back: () => void; open: (target: SettingsTarget) => void; flip: (key: SwitchKey, next: boolean) => void;
  close: () => void; pick: (mode: ReminderMode) => void; rename: (next: string) => void; save: () => void;
};
/** What the sheets read; the container's shape, or a fixture's. */
export type SettingsSheets = Pick<SettingsLook, 'reminderMode' | 'smartGloss' | 'reminderTrouble' | 'signOut' | 'talkDays' | 'appearance' | 'saveName'>;

export function SettingsBody({ state, look, sheet, draft, name, actions }: {
  state: SettingsLookState; look: SettingsSheets; sheet: Sheet; draft: ReminderMode; name: string; actions: SettingsActions;
}) {
  const reminder = reminderSheet({ stored: look.reminderMode, draft, smartGloss: look.smartGloss });
  const talk = look.talkDays;
  return <>
    <Page header={<ScreenHeader title={SETTINGS_TITLE} onBack={actions.back} />}>
      <SettingsSections sections={state.sections} onOpen={actions.open} onFlip={actions.flip} />
      <CloudFoot cloud={state.end} />
    </Page>
    <Sheet open={look.signOut.open} onClose={look.signOut.busy ? () => {} : look.signOut.dismiss} title={SIGN_OUT_CONFIRM.title}
      primary={{ label: SIGN_OUT_CONFIRM.stay, onPress: look.signOut.dismiss, waiting: look.signOut.busy }}>
      <Center><CloudSlot mood={state.signOutCloud.mood} pose={state.signOutCloud.pose} item={state.signOutCloud.item} ground="ground" host="free" size={96} /></Center>
      <Line>{look.signOut.body}</Line>
      <QuietButton label={look.signOut.busy ? SIGN_OUT_CONFIRM.leaving : SIGN_OUT_CONFIRM.leave} onPress={look.signOut.leave} disabled={look.signOut.busy} />
    </Sheet>
    <Sheet open={sheet === 'reminderTime'} onClose={actions.close} title={reminder.title}
      primary={reminder.canSave ? { label: 'Save', onPress: actions.save } : undefined}>
      <Center><CloudSlot mood={reminder.cloud.mood} pose={reminder.cloud.pose} ground="ground" host="perch" size={80} /></Center>
      <Line>{reminder.line}</Line>
      {reminder.options.map((o) => <Option key={o.value} label={o.label} detail={o.detail} chosen={o.chosen} onPress={() => actions.pick(o.value)} />)}
      {look.reminderTrouble ? <Trouble>{look.reminderTrouble}</Trouble> : null}
    </Sheet>
    <Sheet open={sheet === 'talkDays'} onClose={actions.close} title={TALK_DAYS_COPY.row}
      primary={talk.canSave ? { label: TALK_DAYS_COPY.save, onPress: () => talk.save(false), waiting: talk.busy } : undefined}>
      <Line>{TALK_DAYS_COPY.body}</Line>
      <TalkDayChips picked={talk.draft} onPressDay={talk.press} />
      <Line>{talk.line}</Line>
      {talk.on ? <QuietButton label={TALK_DAYS_COPY.turnOff} disabled={talk.busy} onPress={() => talk.save(true)} /> : null}
      {look.reminderTrouble ? <Trouble>{look.reminderTrouble}</Trouble> : null}
    </Sheet>
    <Sheet open={sheet === 'name'} onClose={actions.close} title="Your name"
      primary={name.trim().length > 0 ? { label: 'Save', onPress: () => { look.saveName(name.trim()); actions.close(); } } : undefined}>
      <Line>What your tutor calls you at the start of a session.</Line>
      <Field label="Your name" value={name} onChangeText={actions.rename} placeholder="e.g. James" />
    </Sheet>
    <Sheet open={sheet === 'display'} onClose={actions.close} title={DISPLAY_ROW}>
      <Line>{DISPLAY_SUB}</Line>
      {DISPLAY_OPTIONS.map((o) => <Option key={o.value} label={o.label} chosen={look.appearance.preference === o.value} onPress={() => look.appearance.setPreference(o.value)} />)}
      {look.appearance.error ? <Trouble>{look.appearance.error}</Trouble> : null}
    </Sheet>
    <Sheet open={sheet === 'theme'} onClose={actions.close} title={THEME_ROW}>
      <Line>{THEME_SUB}</Line>
      {THEME_OPTIONS.map((o) => <Option key={o.value} label={o.label} chosen={look.appearance.theme === o.value} onPress={() => look.appearance.setTheme(o.value)} />)}
    </Sheet>
  </>;
}

/** The grouped list every S7b page draws: a header, a card of rows, a footer; a group's Cloud sits on its card. */
export function SettingsSections({ sections, onOpen, onFlip }: {
  sections: SettingsSection[]; onOpen: (target: SettingsTarget) => void; onFlip: (key: SwitchKey, next: boolean) => void;
}) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  return <>{sections.map((section) => <View key={section.key} style={{ gap: 8 }}>
    {section.title || section.cloud ? <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      {section.title ? <Text accessibilityRole="header" style={[t.bold(16), { color: c.ink, flex: 1 }]}>{section.title}</Text> : <View style={{ flex: 1 }} />}
      {section.cloud ? <CloudSlot mood={section.cloud.mood} pose={section.cloud.pose} ground={section.tone === 'sun' ? 'sun' : 'ground'}
        host={section.cloud.pose === 'perch' ? 'perch' : 'free'} size={64} /> : null}
    </View> : null}
    <Card list sun={section.tone === 'sun'}>
      {section.rows.map((r, i) => {
        if (r.kind === 'line') return <View key={r.key} style={{ paddingVertical: 10, flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          {r.bad ? <View aria-hidden accessible={false} style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: c.error }} /> : null}
          <Text accessibilityLiveRegion="polite" style={[t.body(14), { color: c.ink, flex: 1 }]}>{r.title}</Text>
        </View>;
        if (r.kind === 'switch') return <ListRow key={r.key} first={i === 0} title={r.title} detail={r.detail} value={r.on ? 'On' : 'Off'}
          trailing={<SwitchKnob value={!!r.on} disabled={r.saving} on={c.action} off={c.quiet} thumb={c.surface} />}
          onPress={r.saving ? undefined : () => onFlip(r.switchKey!, !r.on)} />;
        return <ListRow key={r.key} first={i === 0} title={r.title} detail={r.detail} value={r.value}
          trailing={r.open ? <View aria-hidden accessible={false}><GoMark size={20} /></View> : undefined}
          onPress={r.open ? () => onOpen(r.open!) : undefined} />;
      })}
    </Card>
    {section.footer ? <Text style={[t.body(14), { color: c.muted }]}>{section.footer}</Text> : null}
  </View>)}</>;
}

export function CloudFoot({ cloud }: { cloud: Cloud }) {
  return <View style={{ alignItems: 'center', marginTop: 16 }}><CloudSlot mood={cloud.mood} pose={cloud.pose} ground="ground" size={140} /></View>;
}

export function Line({ children }: { children: string }) {
  const { theme, colours: c } = useLook();
  return <Text style={[lookText(theme).body(16), { color: c.muted }]}>{children}</Text>;
}

/** A refusal: the error colour's dot beside words in ink, never a red page. */
export function Trouble({ children }: { children: string }) {
  const { theme, colours: c } = useLook();
  return <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
    <View aria-hidden accessible={false} style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: c.error }} />
    <Text accessibilityLiveRegion="polite" style={[lookText(theme).body(14), { color: c.ink, flex: 1 }]}>{children}</Text>
  </View>;
}

function Center({ children }: { children: ReactNode }) {
  return <View style={{ alignItems: 'center' }}>{children}</View>;
}
