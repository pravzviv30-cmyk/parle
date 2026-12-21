import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRICTNESS_OPTIONS, STRICTNESS_SUB, STRICTNESS_TITLE } from '../../tutor/strictness.ts';
import { REMINDER_SMART_LABEL, REMINDER_TIMES } from '../../reminders/reminder.ts';
import { stillFor } from '../cloud/cloudModel.ts';
import {
  correctionsState, dataPrivacyState, helpAboutState, learningPreferencesState, reminderSheet, settingsState,
  type DataPrivacyInput, type HelpAboutInput, type LearningPreferencesInput, type SettingsLookInput,
} from './settingsLookModel.ts';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

export const SETTINGS_FIXTURE: SettingsLookInput = {
  plan: { label: 'Free', sub: null, freeTime: 'A free 10-minute conversation every other day' },
  name: 'Maya', email: 'maya@example.com', demo: false, tutor: 'Émilie', correction: 'Balanced',
  tapToSend: { on: false, saving: false, trouble: null },
  reminder: { status: 'ready', on: true, value: 'Around when you usually practise', note: '', time: 'When I usually practise', talkDays: 'Mon, Wed, Fri', trouble: null },
  trial: null, phone: [],
  appearance: { display: 'Follow device', haptics: { on: true, saving: false, trouble: null }, sound: { on: true, saving: false, trouble: null } },
};

const rows = (s: ReturnType<typeof settingsState>) => s.sections.flatMap((x) => x.rows);

describe('Settings in the new look', () => {
  test('reminder sheet: smart first, then the four presets, the stored mode chosen', () => {
    const sheet = reminderSheet({ stored: 'lunch', draft: 'lunch', smartGloss: '6:00 pm until your rhythm shows' });
    assert.deepEqual(sheet.options.map((o) => o.value), ['smart', ...REMINDER_TIMES.map((t) => t.value)]);
    assert.equal(sheet.options[0]!.label, REMINDER_SMART_LABEL);
    assert.equal(sheet.options[0]!.detail, '6:00 pm until your rhythm shows');
    assert.deepEqual(sheet.options.filter((o) => o.chosen).map((o) => o.value), ['lunch']);
    const smart = reminderSheet({ stored: 'smart', draft: 'smart', smartGloss: 'x' });
    assert.deepEqual(smart.options.filter((o) => o.chosen).map((o) => o.value), ['smart']);
    assert.deepEqual(sheet.cloud, { mood: 'encourage', pose: 'perch' });
  });

  test('reminder sheet: Save is off until the choice changes', () => {
    assert.equal(reminderSheet({ stored: 'lunch', draft: 'lunch', smartGloss: 'x' }).canSave, false);
    const moved = reminderSheet({ stored: 'lunch', draft: 'night', smartGloss: 'x' });
    assert.equal(moved.canSave, true);
    assert.deepEqual(moved.options.filter((o) => o.chosen).map((o) => o.value), ['night']);
  });

  test('Corrections: the three levels from STRICTNESS_OPTIONS, the stored one chosen, a failure under them', () => {
    const s = correctionsState('strict', null);
    assert.equal(s.title, STRICTNESS_TITLE);
    assert.equal(s.line, STRICTNESS_SUB);
    assert.deepEqual(s.options.map((o) => [o.value, o.label, o.detail]), STRICTNESS_OPTIONS.map((o) => [o.value, o.label, o.gloss]));
    assert.deepEqual(s.options.filter((o) => o.chosen).map((o) => o.value), ['strict']);
    assert.equal(s.trouble, null);
    assert.equal(correctionsState('flow', 'Your phone did not save that.').trouble, 'Your phone did not save that.');
    assert.deepEqual(s.cloud, { mood: 'speak', pose: 'sit' });
  });

  test('Settings has no filled button; the corrections row opens Corrections; Policy, Terms and the guide are routes only', () => {
    const s = settingsState(SETTINGS_FIXTURE);
    assert.equal(s.primary, null);
    const all = rows(s);
    assert.equal(all.find((r) => r.key === 'corrects')!.open, 'Corrections');
    assert.equal(all.find((r) => r.key === 'corrects')!.title, 'How Émilie corrects you');
    assert.equal(all.find((r) => r.key === 'dataPrivacy')!.open, 'DataPrivacy');
    assert.equal(all.find((r) => r.key === 'helpAbout')!.open, 'HelpAbout');
    for (const view of ['./SettingsView.tsx', './DataPrivacyView.tsx', './HelpAboutView.tsx', './LearningPreferencesView.tsx', './CorrectionsView.tsx']) {
      const src = read(view);
      assert.doesNotMatch(src, /\bFilledButton\b|\bPressable\b/, `${view} draws a filled button or a raw press`);
      assert.doesNotMatch(src, /PolicyScreen|TermsScreen|tutor\/TutorIntro/, `${view} draws a document in place (N6)`);
      assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, `${view} has a hex`);
    }
    const help = helpAboutState({ contact: 'hello@luvani.app', contactTrouble: null, version: '1.4.0', company: null });
    const opens = help.sections.flatMap((x) => x.rows).map((r) => r.open);
    for (const route of ['Policy', 'Terms', 'TutorIntro']) assert.ok(opens.includes(route as never), `Help does not open ${route}`);
    const data = dataPrivacyState(DATA_FIXTURE);
    assert.equal(data.sections.flatMap((x) => x.rows).find((r) => r.key === 'dataUse')!.open, 'Policy');
  });

  test('Delete account and Sign out are quiet rows: sign out last in the account group, delete alone at the bottom', () => {
    const s = settingsState(SETTINGS_FIXTURE);
    const account = s.sections.find((x) => x.key === 'account')!;
    const signOut = account.rows[account.rows.length - 1]!;
    assert.equal(signOut.key, 'signOut');
    assert.equal(signOut.open, 'signOut');
    assert.equal(signOut.danger, false);
    assert.equal(s.sections[s.sections.length - 1]!.key, 'account', 'Delete account is a link alone below the list, not a row in a card');
    assert.deepEqual(s.deleteLink, { label: 'Delete account', open: 'DeleteAccount' });
    assert.deepEqual(s.signOutCloud, { mood: 'proud', pose: 'hold', item: 'card' });
  });

  test('the Plan group is the sun with Cloud wink perch, the page\'s one Cloud', () => {
    const s = settingsState(SETTINGS_FIXTURE);
    const plan = s.sections[0]!;
    assert.equal(plan.key, 'plan');
    assert.equal(plan.tone, 'sun');
    assert.deepEqual(plan.cloud, { mood: 'wink', pose: 'perch', ground: 'ground' });
    assert.ok(!('end' in s), 'one Cloud on Settings (M4): no Cloud at the end of the page');
    assert.equal(s.sections.filter((x) => x.tone === 'sun').length, 1);
  });

  test('Practice: one Learning preferences row, Tap to send, the reminder rows; the status retry is a quiet row', () => {
    const s = settingsState(SETTINGS_FIXTURE);
    const practice = s.sections.find((x) => x.key === 'practice')!;
    assert.deepEqual(practice.rows.map((r) => r.key), ['preferences', 'tapToSend', 'corrects', 'reminder', 'reminderTime', 'talkDays']);
    assert.equal(practice.rows.find((r) => r.key === 'reminderTime')!.open, 'reminderTime');
    const unread = settingsState({ ...SETTINGS_FIXTURE, reminder: { ...SETTINGS_FIXTURE.reminder, status: 'unread' } });
    const retry = rows(unread).find((r) => r.key === 'reminderRetry')!;
    assert.equal(retry.kind, 'row');
    assert.equal(retry.open, 'reminderRetry');
    assert.ok(!rows(unread).some((r) => r.key === 'reminder'));
    const checking = settingsState({ ...SETTINGS_FIXTURE, reminder: { ...SETTINGS_FIXTURE.reminder, status: 'checking' } });
    assert.ok(rows(checking).some((r) => r.kind === 'line' && r.key === 'reminderStatus'));
    assert.ok(!rows(checking).some((r) => r.key === 'reminderRetry'));
  });

  test('states: the phone said no (encourage sit), a switch that did not save (oops perch, the line under the row)', () => {
    const said = settingsState({ ...SETTINGS_FIXTURE, phone: [{ key: 'notifications', label: 'Notifications are off', sub: 'Turn them on in Settings' }] });
    const phone = said.sections.find((x) => x.key === 'phone')!;
    assert.deepEqual(phone.cloud, { mood: 'encourage', pose: 'sit', ground: 'ground' });
    assert.equal(phone.rows[0]!.open, 'phone:notifications');
    const failed = settingsState({ ...SETTINGS_FIXTURE, tapToSend: { on: false, saving: false, trouble: 'That preference could not be saved. Try again.' } });
    const practice = failed.sections.find((x) => x.key === 'practice')!;
    const at = practice.rows.findIndex((r) => r.key === 'tapToSend');
    assert.equal(practice.rows[at + 1]!.kind, 'line');
    assert.equal(practice.rows[at + 1]!.bad, true);
    assert.deepEqual(practice.cloud, { mood: 'oops', pose: 'perch', ground: 'ground' });
    assert.equal(settingsState(SETTINGS_FIXTURE).sections.find((x) => x.key === 'practice')!.cloud, undefined);
  });

  test('Appearance, Name and Email are drawn', () => {
    const keys = rows(settingsState(SETTINGS_FIXTURE)).map((r) => r.key);
    for (const k of ['display', 'haptics', 'sound', 'name', 'email']) assert.ok(keys.includes(k), `${k} missing`);
    assert.ok(!keys.includes('theme'), 'one theme (MF): no theme row');
    const noDisplay = rows(settingsState({ ...SETTINGS_FIXTURE, appearance: { ...SETTINGS_FIXTURE.appearance, display: null } })).map((r) => r.key);
    assert.ok(!noDisplay.includes('display'));
  });

  test('Learning preferences: the correction row opens Corrections instead of editing', () => {
    const s = learningPreferencesState(PREFS_FIXTURE);
    const all = s.sections.flatMap((x) => x.rows);
    const corrects = all.find((r) => r.key === 'corrects')!;
    assert.equal(corrects.open, 'Corrections');
    assert.equal(corrects.value, 'Balanced');
    assert.deepEqual(s.cloud, { mood: 'speak', pose: 'sit' });
    assert.doesNotMatch(read('./LearningPreferencesView.tsx'), /withStrictness/);
  });

  test('Data and privacy: Download your data opens the password re-check; Help opens its sheet', () => {
    const d = dataPrivacyState(DATA_FIXTURE);
    assert.equal(d.sections.flatMap((x) => x.rows).find((r) => r.key === 'download')!.open, 'download');
    assert.deepEqual(d.cloud, { mood: 'calm', pose: 'sit' });
    const h = helpAboutState({ contact: 'hello@luvani.app', contactTrouble: null, version: null, company: null } satisfies HelpAboutInput);
    assert.equal(h.sections.flatMap((x) => x.rows).find((r) => r.key === 'help')!.open, 'help');
    assert.deepEqual(h.helpCloud, { mood: 'listen', pose: 'perch' });
    const none = helpAboutState({ contact: null, contactTrouble: null, version: null, company: null });
    assert.ok(!none.sections.flatMap((x) => x.rows).some((r) => r.key === 'help'));
  });
});

const DATA_FIXTURE: DataPrivacyInput = {
  tutor: 'Émilie', consent: { on: true, saving: false, trouble: null }, speech: null,
  exporting: false, exportTrouble: null, footer: 'We never sell your data.',
};
const PREFS_FIXTURE: LearningPreferencesInput = {
  intro: 'These shape how your tutor talks with you.', goal: 'Regular', goalLine: '10 minutes a day',
  correction: 'Balanced', pace: false, voiceSlower: false, typing: false,
  learningFor: 'Travel', startingPoint: 'From the start',
};

describe('Settings to boards M4 and M6 (stage 6 step 4)', () => {
  test('Settings follows boards M4 and M6 row by row: chevrons only where a row opens a page or sheet (F1510)', () => {
    const s = settingsState({ ...SETTINGS_FIXTURE, reminder: { ...SETTINGS_FIXTURE.reminder, status: 'unread' } });
    const go = (key: string) => rows(s).find((r) => r.key === key)!.go;
    for (const key of ['plan', 'freeTime', 'preferences', 'corrects', 'dataPrivacy', 'helpAbout', 'name']) assert.equal(go(key), true, `${key} opens a page or sheet`);
    for (const key of ['email', 'signOut', 'tapToSend', 'reminderRetry']) assert.equal(go(key), false, `${key} draws no chevron`);
    const view = read('./SettingsView.tsx');
    assert.match(view, /trailing=\{r\.go \? <Go disc=\{sun\} \/> : undefined\}/, 'the view draws the chevron the model decides');
    assert.match(view, /<LinkButton label=\{state\.deleteLink\.label\}/, 'Delete account is a link');
    assert.doesNotMatch(view, /<CloudFoot cloud=\{state\.end\}/);
  });

  test('every Settings Cloud stands on the page, so dark refuses it rather than drawing it on the dark ground (F1506)', () => {
    const failing = settingsState({ ...SETTINGS_FIXTURE, tapToSend: { on: false, saving: false, trouble: 'No.' },
      phone: [{ key: 'n', label: 'Notifications are off', sub: 'Turn them on.' }] });
    const clouds = failing.sections.flatMap((x) => (x.cloud ? [x.cloud] : []));
    assert.ok(clouds.length >= 3, `only ${clouds.length} section Clouds`);
    for (const cloud of clouds) {
      assert.equal(cloud.ground, 'ground', `${cloud.mood} ${cloud.pose} declares ${cloud.ground}`);
      assert.equal(stillFor({ mode: 'dark', room: false, ground: cloud.ground!, mood: cloud.mood, pose: cloud.pose }), null);
      assert.notEqual(stillFor({ mode: 'light', room: false, ground: cloud.ground!, mood: cloud.mood, pose: cloud.pose }), null);
    }
    assert.match(read('./SettingsView.tsx'), /ground=\{section\.cloud\.ground\}/, 'the view draws the ground the model declares');
  });
});

describe('Settings sheets after the S7b push review (stage 6 step 4)', () => {
  test('talk days: a save that took closes the sheet, as the old Settings did; a failed one keeps it open with the line (F1511)', () => {
    const hook = read('../../settings/useSettingsLookData.ts');
    assert.match(hook, /const saveTalkDays = \(off: boolean\): Promise<boolean> => \{/);
    assert.match(hook, /setStored\(\(was\) => \(was === null \? was : \{ \.\.\.was, talkDays: \[\.\.\.days\] \}\)\);\s*return true;/);
    const view = read('./SettingsView.tsx');
    assert.match(view, /onPress: \(\) => \{ void talk\.save\(false\)\.then\(\(ok\) => \{ if \(ok\) actions\.close\(\); \}\); \}/);
    assert.match(view, /onPress=\{\(\) => \{ void talk\.save\(true\)\.then\(\(ok\) => \{ if \(ok\) actions\.close\(\); \}\); \}\}/);
  });

  test('the reminder time: Save waits while the write runs, and a second tap writes nothing (F1515)', () => {
    const hook = read('../../settings/useSettingsLookData.ts');
    assert.match(hook, /const chooseReminderTime = async \(value: ReminderMode\): Promise<boolean> => \{\s*if \(row === null \|\| reminderBusy \|\| !ownsNow\(\)\) return false;\s*setReminderBusy\(true\);/);
    assert.match(hook, /\} finally \{\s*if \(ownsNow\(\)\) setReminderBusy\(false\);\s*\}\s*\};/);
    assert.match(hook, /reminderBusy,\n/);
    const view = read('./SettingsView.tsx');
    assert.match(view, /primary=\{reminder\.canSave \? \{ label: 'Save', onPress: actions\.save, waiting: look\.reminderBusy \} : undefined\}/);
  });
});

describe('the four new-only Settings pages with the flag off (S7b push review, stage 6 step 4)', () => {
  test('Delete account, Corrections, Data and privacy, and Help and about open the new look only with the flag on; off, the old Settings, which holds all four (F1517)', () => {
    const root = read('../../nav/RootNavigator.tsx');
    const OLD = "<SettingsScreen onSignOut={onSignOut} onDeleteAccount={onDeleteAccount} />";
    for (const [name, view] of [['DeleteAccount', '<DeleteAccountView onDeleteAccount={onDeleteAccount} />'], ['Corrections', '<CorrectionsView />'], ['DataPrivacy', '<DataPrivacyView />'], ['HelpAbout', '<HelpAboutView />']]) {
      assert.ok(root.includes(`<Stack.Screen name="${name}">{() => lookFor('${name}') === 'new' ? ${view} : ${OLD}}</Stack.Screen>`), `${name} opens the new look with the flag off`);
    }
  });
});
