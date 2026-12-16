/** Settings and its S7b pages in the new look, on fixtures (stage 6 S7b): no network, no navigation, no store. */
import type { ReactElement } from 'react';
import { SettingsBody, type Sheet, type SettingsSheets } from '../look/settings/SettingsView.tsx';
import { LearningPreferencesBody } from '../look/settings/LearningPreferencesView.tsx';
import { CorrectionsBody } from '../look/settings/CorrectionsView.tsx';
import { DataPrivacyBody, type DownloadSheet } from '../look/settings/DataPrivacyView.tsx';
import { HelpAboutBody } from '../look/settings/HelpAboutView.tsx';
import {
  correctionsState, dataPrivacyState, helpAboutState, learningPreferencesState, settingsState,
  type DataPrivacyInput, type LearningPreferencesInput, type SettingsLookInput,
} from '../look/settings/settingsLookModel.ts';
import { helpSheet } from '../settings/helpSheet.ts';
import type { ReminderMode } from '../reminders/reminder.ts';

const none = () => {};
const maya: SettingsLookInput = {
  plan: { label: 'Free', sub: null, freeTime: 'A free 10-minute conversation every other day' },
  name: 'Maya', email: 'maya@example.com', demo: false, tutor: 'Émilie', correction: 'Balanced',
  tapToSend: { on: false, saving: false, trouble: null },
  reminder: { status: 'ready', on: true, value: 'Around when you usually practise', note: '', time: 'When I usually practise', talkDays: 'Mon, Wed, Fri', trouble: null },
  trial: null, phone: [],
  appearance: { display: 'Follow device', theme: 'Citron', haptics: { on: true, saving: false, trouble: null }, sound: { on: true, saving: false, trouble: null } },
};
const sheets = (over: Partial<SettingsSheets> = {}): SettingsSheets => ({
  reminderMode: 'smart', smartGloss: '6:00 pm until your rhythm shows', reminderTrouble: null,
  signOut: { open: false, busy: false, body: 'Your French stays saved to your account.', ask: none, dismiss: none, leave: none },
  talkDays: { open: none, draft: [2, 4, 6], press: none, line: 'Mon, Wed and Fri', canSave: true, busy: false, on: true, save: none },
  appearance: { preference: 'system', setPreference: none, error: null, theme: 'citron', setTheme: none } as unknown as SettingsSheets['appearance'],
  saveName: none, ...over,
});
const settings = (input: SettingsLookInput, look = sheets(), sheet: Sheet = 'none', draft: ReminderMode = 'smart') => () =>
  <SettingsBody state={settingsState(input)} look={look} sheet={sheet} draft={draft} name="Maya"
    actions={{ back: none, open: none, flip: none, close: none, pick: none, rename: none, save: none }} />;

const prefs: LearningPreferencesInput = {
  intro: 'These shape how your tutor talks with you. They never change the level you’ve earned.', goal: 'Regular', goalLine: '10 minutes a day',
  correction: 'Balanced', pace: false, voiceSlower: false, typing: false, learningFor: 'Travel', startingPoint: 'From the start',
};
const data: DataPrivacyInput = {
  tutor: 'Émilie', consent: { on: true, saving: false, trouble: null }, speech: null, exporting: false, exportTrouble: null,
  footer: 'Your conversations stay yours. We never sell your data.',
};
const download = (over: Partial<DownloadSheet> = {}): DownloadSheet =>
  ({ open: false, hasPassword: true, password: '', setPassword: none, busy: false, trouble: null, provider: 'Google', verify: none, close: none, ...over });
const helpInput = { contact: 'hello@luvani.app', contactTrouble: null, version: '1.4.0', company: null };
const help = (open: boolean) => ({ open, trouble: null, view: helpSheet(false, 'hello@luvani.app'), close: none, write: none });

export const SETTINGS_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-settings-first': { label: 'Settings', render: settings(maya) },
  'look-settings-end': { label: 'Settings: the end of the page', render: settings(maya) },
  'look-settings-phone-said-no': { label: 'Settings: the phone said no', render: settings({ ...maya,
    phone: [{ key: 'notifications', label: 'Notifications are off', sub: 'Turn them on in your phone’s settings to get reminders.' }] }) },
  'look-settings-switch-failed': { label: 'Settings: a switch that did not save', render: settings({ ...maya,
    tapToSend: { on: false, saving: false, trouble: 'That preference could not be saved. Try again.' } }) },
  'look-settings-reminder-checking': { label: 'Settings: checking the reminder', render: settings({ ...maya, reminder: { ...maya.reminder, status: 'checking' } }) },
  'look-settings-reminder-unread': { label: 'Settings: the reminder could not be read', render: settings({ ...maya, reminder: { ...maya.reminder, status: 'unread' } }) },
  'look-settings-reminder-sheet': { label: 'Settings: when to remind you', render: settings(maya, sheets(), 'reminderTime') },
  'look-settings-reminder-sheet-changed': { label: 'Settings: when to remind you, changed', render: settings(maya, sheets(), 'reminderTime', 'night') },
  'look-settings-reminder-sheet-failed': { label: 'Settings: when to remind you, not saved', render: settings(maya,
    sheets({ reminderTrouble: 'Your phone did not save that. The reminder is unchanged, and you can try again.' }), 'reminderTime', 'night') },
  'look-settings-sign-out': { label: 'Settings: sign out?', render: settings(maya, sheets({ signOut: { ...sheets().signOut, open: true } })) },
  'look-prefs-first': { label: 'Learning preferences', render: () => <LearningPreferencesBody state={learningPreferencesState(prefs)} sheet="none"
    picked={{ daily: 'regular', goal: null, stated: null }} actions={{ back: none, open: none, flip: none, close: none, chooseDaily: none, chooseGoal: none, chooseStated: none }} /> },
  'look-corrections-first': { label: 'How your tutor corrects you', render: () => <CorrectionsBody state={correctionsState('balanced', null)} actions={{ back: none, choose: none }} /> },
  'look-corrections-failed': { label: 'How your tutor corrects you: not saved', render: () => <CorrectionsBody
    state={correctionsState('balanced', 'Your phone did not save that. Your tutor keeps the old setting, and you can try again.')} actions={{ back: none, choose: none }} /> },
  'look-data-first': { label: 'Data and privacy', render: () => <DataPrivacyBody state={dataPrivacyState(data)} download={download()} actions={{ back: none, open: none, flip: none }} /> },
  'look-data-download': { label: 'Data and privacy: download your data', render: () => <DataPrivacyBody state={dataPrivacyState(data)} download={download({ open: true })} actions={{ back: none, open: none, flip: none }} /> },
  'look-help-first': { label: 'Help and about', render: () => <HelpAboutBody state={helpAboutState(helpInput)} help={help(false)} actions={{ back: none, open: none }} /> },
  'look-help-sheet': { label: 'Help and about: help and feedback', render: () => <HelpAboutBody state={helpAboutState(helpInput)} help={help(true)} actions={{ back: none, open: none }} /> },
};
