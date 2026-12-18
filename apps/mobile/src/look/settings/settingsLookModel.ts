/**
 * Settings and its pages in the new look (stage 6 S7b; boards Account and
 * Sheets). Every word is an existing module's; this decides only what is drawn
 * where and what each row opens. Imports no React and no React Native.
 */
import { DAILY_GOAL_ROW } from '../../profile/dailyGoal.ts';
import { PREFER_TYPING_ROW, PREFER_TYPING_SUB } from '../../profile/typing.ts';
import { PACE_ROW, PACE_SUB } from '../../tutor/pace.ts';
import { VOICE_SPEED_ROW, VOICE_SPEED_SUB } from '../../tutor/voiceSpeed.ts';
import { STRICTNESS_OPTIONS, STRICTNESS_ROW, STRICTNESS_SUB, STRICTNESS_TITLE, type Strictness } from '../../tutor/strictness.ts';
import { REMINDER_ROW, REMINDER_SMART_LABEL, REMINDER_TIMES, REMINDER_TIME_SUB, REMINDER_TIME_TITLE, TALK_DAYS_COPY, type ReminderMode } from '../../reminders/reminder.ts';
import { TRIAL_REMINDER_OPEN_SETTINGS, TRIAL_REMINDER_ROW } from '../../reminders/trialReminder.ts';
import { TAP_TO_SEND_COPY } from '../../live/liveRoomView.ts';
import { CONSENT_ROW, CONSENT_SUB } from '../../analytics/consent.ts';
import { TERMS_TITLE } from '../../legal/terms.ts';
import {
  ACCOUNT_GROUP, ACKNOWLEDGEMENTS_ROW, APPEARANCE_GROUP, CONNECTION_HELP_ROW, DATA_USE_ROW, DATA_USE_SUB, DELETE_ROW,
  DEMO_ROW, DEMO_VALUE, DISPLAY_ROW, DOWNLOAD_BUSY, DOWNLOAD_ROW, DOWNLOAD_SUB, EMAIL_ROW, EMAIL_UNKNOWN, FREE_TIME_ROW,
  HELP_GROUP, LOCAL_PRACTICE_ROW, LOCAL_PRACTICE_SUB, NAME_ROW, NAME_UNSET_VALUE, PHONE_FOOTER, PLAN_ROW, PRACTICE_GROUP,
  PRIVACY_GROUP, PRIVACY_POLICY_ROW, REMINDERS_GROUP, SAVED_ROW, SETTINGS_TITLE, SIGN_OUT_ROW, SUBSCRIPTION_GROUP,
  TUTOR_MEMORY_SETTINGS_ROW, VERSION_ROW, correctsRow, tutorMemorySettingsSub,
} from '../../settings/sections.ts';
import {
  GOAL_FOOTER, GOAL_GROUP, GOAL_ROW, HELP_FEEDBACK_ROW, LEARNING_PREFERENCES_ROW, LEARNING_PREFERENCES_TITLE,
  ROUTINE_GROUP, STARTING_POINT_GROUP, STARTING_POINT_ROW, TUTOR_HELPS_GROUP,
} from '../../settings/profileView.ts';
import { STATED_LEVEL_FOOTER } from '../../profile/practicePreferences.ts';
import type { CloudGround, CloudItem, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

/** The old Settings' words for the reminder status (SettingsScreen.tsx), kept. */
export const REMINDER_CHECKING = 'Checking reminder status…';
export const REMINDER_UNREAD = 'Reminder status could not be read. Try again before changing it.';
export const REMINDER_RETRY = 'Retry reminder status';
export const HAPTICS_ROW = 'Haptic feedback';
export const HAPTICS_SUB = 'A gentle tap when an action lands. Motion follows your phone’s accessibility setting.';
export const SOUND_ROW = 'Sound effects';
export const SOUND_SUB = 'Short sounds when you finish something. They follow your phone’s silent switch and stay quiet while you speak or listen.';
export { SETTINGS_TITLE, LEARNING_PREFERENCES_TITLE, PRIVACY_GROUP as DATA_PRIVACY_TITLE, HELP_GROUP as HELP_ABOUT_TITLE };

/** A section's Cloud stands on the page above its card, so it declares the page's ground (F1506). */
export type Cloud = { mood: CloudMood; pose: CloudPose; item?: CloudItem };
export type SectionCloud = Cloud & { ground: CloudGround };

/** What a row opens: a route name, or a sheet or action the view's container runs. */
export type SettingsTarget =
  | 'LearningPreferences' | 'Corrections' | 'DataPrivacy' | 'HelpAbout' | 'DeleteAccount' | 'Subscription'
  | 'Policy' | 'Terms' | 'TutorIntro' | 'TutorMemory' | 'Conversations' | 'practice'
  | 'name' | 'signOut' | 'reminderTime' | 'talkDays' | 'reminderRetry' | 'display'
  | 'trialSettings' | 'help' | 'download' | 'acknowledgements' | 'dailyGoal' | 'goal' | 'startingPoint' | `phone:${string}`;
/** Which switch a switch row flips. */
export type SwitchKey = 'tapToSend' | 'reminder' | 'haptics' | 'sound' | 'consent' | 'speech' | 'trial' | 'pace' | 'voiceSlower' | 'typing';

export type SettingsRow = {
  key: string; kind: 'row' | 'switch' | 'line';
  title: string; detail?: string; value?: string;
  open?: SettingsTarget; switchKey?: SwitchKey; on?: boolean; saving?: boolean;
  /** A chevron: the row opens a page or a sheet (boards M4, M6). Sign out, actions and switches draw none. */ go: boolean;
  /** A line that reports a refusal: the error colour's dot, never a red page. */ bad?: boolean;
  /** Always false: no row on these pages is drawn in the error colour. */ danger: false;
};
export type SettingsSection = { key: string; title?: string; tone?: 'sun'; cloud?: SectionCloud; footer?: string; rows: SettingsRow[] };
export type Toggle = { on: boolean; saving: boolean; trouble: string | null };

const row = (key: string, title: string, open?: SettingsTarget, more: Partial<SettingsRow> = {}): SettingsRow =>
  ({ key, kind: 'row', title, open, go: open !== undefined, danger: false, ...more });
const toggle = (key: SwitchKey, title: string, t: Toggle, detail?: string): SettingsRow[] => [
  { key, kind: 'switch', title, detail, switchKey: key, on: t.on, saving: t.saving, go: false, danger: false },
  ...(t.trouble ? [line(`${key}Trouble`, t.trouble, true)] : []),
];
const line = (key: string, title: string, bad = false): SettingsRow => ({ key, kind: 'line', title, bad, go: false, danger: false });
/** A switch that did not save turns its group's Cloud to oops on a perch. */
const failed = (rows: SettingsRow[]): SectionCloud | undefined => rows.some((r) => r.bad) ? { mood: 'oops', pose: 'perch', ground: 'ground' } : undefined;

export type SettingsLookInput = {
  plan: { label: string | null; sub: string | null; freeTime: string | null };
  name: string | null; email: string | null; demo: boolean; tutor: string; correction: string | undefined;
  tapToSend: Toggle;
  reminder: { status: 'none' | 'checking' | 'unread' | 'ready'; on: boolean; value: string; note: string; time: string | null; talkDays: string | null; trouble: string | null };
  /** The trial reminder (reminders/trialReminder.ts trialReminderRowView), null when not shown. */
  trial: (Toggle & { detail: string; blocked: boolean }) | null;
  /** Each refused permission (settings/phone.ts phoneRows). */ phone: { key: string; label: string; sub: string }[];
  /** display is null when the old Settings hides its row. */
  appearance: { display: string | null; haptics: Toggle; sound: Toggle };
};

export type SettingsLookState = {
  sections: SettingsSection[];
  /** P4 on a calm list: no filled button. */ primary: null;
  /** Delete account: a link alone below the list (M4, MP-SE8). */ deleteLink: { label: string; open: 'DeleteAccount' };
  signOutCloud: Cloud;
};

export function settingsState(input: SettingsLookInput): SettingsLookState {
  const r = input.reminder;
  const practice: SettingsRow[] = [
    row('preferences', LEARNING_PREFERENCES_ROW, 'LearningPreferences'),
    ...toggle('tapToSend', TAP_TO_SEND_COPY.label, input.tapToSend, TAP_TO_SEND_COPY.settingsSub),
    row('corrects', correctsRow(input.tutor), 'Corrections', { value: input.correction }),
    ...(r.status === 'checking' ? [line('reminderStatus', REMINDER_CHECKING)] : []),
    ...(r.status === 'unread' ? [line('reminderStatus', REMINDER_UNREAD), row('reminderRetry', REMINDER_RETRY, 'reminderRetry', { go: false })] : []),
    ...(r.status === 'ready' && r.note ? [line('reminderNote', r.note)] : []),
    ...(r.status === 'ready' ? [{ key: 'reminder', kind: 'switch' as const, title: REMINDER_ROW, detail: r.value, switchKey: 'reminder' as const, on: r.on, go: false, danger: false as const }] : []),
    ...(r.status === 'ready' && r.trouble ? [line('reminderTrouble', r.trouble, true)] : []),
    ...(r.status === 'ready' && r.on && r.time ? [row('reminderTime', REMINDER_TIME_TITLE, 'reminderTime', { value: r.time })] : []),
    ...(r.status === 'ready' && r.talkDays !== null ? [row('talkDays', TALK_DAYS_COPY.row, 'talkDays', { value: r.talkDays })] : []),
    ...(input.trial ? toggle('trial', TRIAL_REMINDER_ROW, input.trial, input.trial.detail) : []),
    ...(input.trial?.blocked ? [row('trialSettings', TRIAL_REMINDER_OPEN_SETTINGS, 'trialSettings')] : []),
  ];
  const appearance: SettingsRow[] = [
    ...(input.appearance.display !== null ? [row('display', DISPLAY_ROW, 'display', { value: input.appearance.display })] : []),
    ...toggle('haptics', HAPTICS_ROW, input.appearance.haptics, HAPTICS_SUB),
    ...toggle('sound', SOUND_ROW, input.appearance.sound, SOUND_SUB),
  ];
  const sections: SettingsSection[] = [
    { key: 'plan', title: SUBSCRIPTION_GROUP, tone: 'sun', cloud: { mood: 'wink', pose: 'perch', ground: 'ground' }, rows: [
      row('plan', PLAN_ROW, 'Subscription', input.plan.label ? { value: input.plan.label } : { detail: input.plan.sub ?? undefined }),
      ...(input.plan.freeTime ? [row('freeTime', FREE_TIME_ROW, 'Subscription', { value: input.plan.freeTime })] : []),
    ] },
    { key: 'practice', title: PRACTICE_GROUP, cloud: failed(practice), footer: r.status === 'ready' ? PHONE_FOOTER : undefined, rows: practice },
    ...(input.phone.length > 0 ? [{ key: 'phone', title: REMINDERS_GROUP, cloud: { mood: 'encourage', pose: 'sit', ground: 'ground' } as SectionCloud,
      rows: input.phone.map((p) => row(`phone:${p.key}`, p.label, `phone:${p.key}`, { detail: p.sub })) }] : []),
    { key: 'appearance', title: APPEARANCE_GROUP, cloud: failed(appearance), rows: appearance },
    { key: 'more', rows: [row('dataPrivacy', PRIVACY_GROUP, 'DataPrivacy'), row('helpAbout', HELP_GROUP, 'HelpAbout')] },
    { key: 'account', title: ACCOUNT_GROUP, rows: [
      row('name', NAME_ROW, 'name', { value: input.name ?? NAME_UNSET_VALUE }),
      row('email', EMAIL_ROW, undefined, { value: input.email ?? EMAIL_UNKNOWN }),
      ...(input.demo ? [row('demo', DEMO_ROW, undefined, { detail: DEMO_VALUE })] : []),
      row('signOut', SIGN_OUT_ROW, 'signOut', { go: false }),
    ] },
  ];
  return { sections, primary: null, deleteLink: { label: DELETE_ROW, open: 'DeleteAccount' }, signOutCloud: { mood: 'proud', pose: 'hold', item: 'card' } };
}

export type ChoiceOption<V extends string> = { value: V; label: string; detail?: string; chosen: boolean };

/** The Reminder time sheet: smart first with its gloss, then the four presets; Save only once the choice moved. */
export function reminderSheet({ stored, draft, smartGloss }: { stored: ReminderMode; draft: ReminderMode; smartGloss: string }) {
  const options: ChoiceOption<ReminderMode>[] = [
    { value: 'smart', label: REMINDER_SMART_LABEL, detail: smartGloss, chosen: draft === 'smart' },
    ...REMINDER_TIMES.map((t) => ({ value: t.value as ReminderMode, label: t.label, detail: t.gloss, chosen: draft === t.value })),
  ];
  return { title: REMINDER_TIME_TITLE, line: REMINDER_TIME_SUB, options, canSave: draft !== stored, cloud: { mood: 'encourage', pose: 'perch' } as Cloud };
}

/** How your tutor corrects you: the one correction editor in the new look. */
export function correctionsState(stored: Strictness, trouble: string | null) {
  return {
    title: STRICTNESS_TITLE, line: STRICTNESS_SUB, trouble,
    options: STRICTNESS_OPTIONS.map((o): ChoiceOption<Strictness> => ({ value: o.value, label: o.label, detail: o.gloss, chosen: o.value === stored })),
    cloud: { mood: 'speak', pose: 'sit' } as Cloud,
  };
}

export type LearningPreferencesInput = {
  intro: string; goal: string; goalLine: string; correction: string | undefined;
  pace: boolean; voiceSlower: boolean; typing: boolean; learningFor: string; startingPoint: string;
};

/** The old screen's rows and values; the correction row opens Corrections instead of editing. */
export function learningPreferencesState(input: LearningPreferencesInput) {
  const sw = (key: SwitchKey, title: string, on: boolean, detail: string): SettingsRow =>
    ({ key, kind: 'switch', title, detail, switchKey: key, on, go: false, danger: false });
  const sections: SettingsSection[] = [
    { key: 'routine', title: ROUTINE_GROUP, rows: [row('goal', DAILY_GOAL_ROW, 'dailyGoal', { value: input.goal, detail: input.goalLine })] },
    { key: 'helps', title: TUTOR_HELPS_GROUP, rows: [
      row('corrects', STRICTNESS_ROW, 'Corrections', { value: input.correction }),
      sw('pace', PACE_ROW, input.pace, PACE_SUB),
      sw('voiceSlower', VOICE_SPEED_ROW, input.voiceSlower, VOICE_SPEED_SUB),
      sw('typing', PREFER_TYPING_ROW, input.typing, PREFER_TYPING_SUB),
    ] },
    { key: 'goalFor', title: GOAL_GROUP, footer: GOAL_FOOTER, rows: [row('learningFor', GOAL_ROW, 'goal', { detail: input.learningFor })] },
    { key: 'start', title: STARTING_POINT_GROUP, footer: STATED_LEVEL_FOOTER, rows: [row('startingPoint', STARTING_POINT_ROW, 'startingPoint', { detail: input.startingPoint })] },
  ];
  return { title: LEARNING_PREFERENCES_TITLE, intro: input.intro, sections, cloud: { mood: 'speak', pose: 'sit' } as Cloud };
}

export type DataPrivacyInput = {
  tutor: string; consent: Toggle; /** null while the speech dataset is off. */ speech: (Toggle & { title: string; detail: string }) | null;
  exporting: boolean; exportTrouble: string | null; footer: string;
};

export function dataPrivacyState(input: DataPrivacyInput) {
  const rows: SettingsRow[] = [
    ...toggle('consent', CONSENT_ROW, input.consent, CONSENT_SUB),
    ...(input.speech ? toggle('speech', input.speech.title, input.speech, input.speech.detail) : []),
    row('memory', TUTOR_MEMORY_SETTINGS_ROW, 'TutorMemory', { detail: tutorMemorySettingsSub(input.tutor) }),
    row('dataUse', DATA_USE_ROW, 'Policy', { detail: DATA_USE_SUB }),
    row('saved', SAVED_ROW, 'Conversations'),
    row('download', DOWNLOAD_ROW, 'download', { detail: input.exporting ? DOWNLOAD_BUSY : DOWNLOAD_SUB }),
    ...(input.exportTrouble ? [line('downloadTrouble', input.exportTrouble, true)] : []),
  ];
  return { title: PRIVACY_GROUP, sections: [{ key: 'data', footer: input.footer, cloud: failed(rows), rows }] as SettingsSection[], cloud: { mood: 'calm', pose: 'sit' } as Cloud };
}

export type HelpAboutInput = { contact: string | null; contactTrouble: string | null; version: string | null; company: string | null };

export function helpAboutState(input: HelpAboutInput) {
  const rows: SettingsRow[] = [
    ...(input.contactTrouble ? [line('contactTrouble', input.contactTrouble, true)] : []),
    ...(input.contact ? [row('help', HELP_FEEDBACK_ROW, 'help', { value: input.contact })] : []),
    row('guide', CONNECTION_HELP_ROW, 'TutorIntro'),
    row('local', LOCAL_PRACTICE_ROW, 'practice', { detail: LOCAL_PRACTICE_SUB }),
    row('policy', PRIVACY_POLICY_ROW, 'Policy'),
    row('terms', TERMS_TITLE, 'Terms'),
    row('acknowledgements', ACKNOWLEDGEMENTS_ROW, 'acknowledgements'),
    ...(input.version ? [row('version', VERSION_ROW, undefined, { value: input.version })] : []),
  ];
  return { title: HELP_GROUP, sections: [{ key: 'help', footer: input.company ?? undefined, rows }] as SettingsSection[],
    cloud: { mood: 'listen', pose: 'perch' } as Cloud, helpCloud: { mood: 'listen', pose: 'perch' } as Cloud };
}
