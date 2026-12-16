/**
 * What the new-look Corrections, Learning preferences, Data and privacy and
 * Help and about pages read and write (stage 6 S7b). The same calls the old
 * `SettingsScreen.tsx` and `LearningPreferencesScreen.tsx` make for these rows,
 * kept outside `look/` because they reach stores and auth (look/importBan.test.ts).
 */
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/useAuth.tsx';
import { useProfile } from '../app/ProfileContext.tsx';
import { saveProfile, withDailyGoal, withOnboardingGoal, withPreferTyping, withStatedLevel } from '../profile/store.ts';
import { goalOf } from '../onboarding/goalLine.ts';
import { dailyGoalOf, goalLine } from '../profile/dailyGoal.ts';
import { GOAL_CHOICES, goalChoiceOf } from '../game/profileStatsView.ts';
import { prefersTyping } from '../profile/typing.ts';
import { practicePreferencesOf } from '../profile/practicePreferences.ts';
import { paceOf, withPace } from '../tutor/pace.ts';
import { voiceSpeedSwitchFor } from '../tutor/voiceSpeed.ts';
import { useVoiceSpeed } from '../live/useVoiceSpeed.ts';
import { STRICTNESS_OPTIONS, strictnessOf, withStrictness, type Strictness } from '../tutor/strictness.ts';
import { tutorNameOf } from '../tutor/tutorName.ts';
import { CONSENT_SAVE_TROUBLE, LINK_TROUBLE, PRIVACY_INTRO } from './sections.ts';
import { LEARNING_PREFERENCES_INTRO, onboardingGoalTitle, statedLevelTitle } from './profileView.ts';
import { analyticsAllowed } from '../analytics/consent.ts';
import { loadConsent, saveConsent } from '../analytics/consentStore.ts';
import { SPEECH_CONSENT_LABEL, SPEECH_CONSENT_SAVE_TROUBLE, SPEECH_CONSENT_SUB, SPEECH_CONSENT_VERSION, SPEECH_DATASET_ENABLED, speechConsentGranted } from '../speechDataset/consent.ts';
import { loadSpeechConsent, saveSpeechConsent } from '../speechDataset/consentStore.ts';
import { downloadVerifiedAccountData } from '../privacy/export.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { companyLine, contactRow, privacyNote } from '../legal/company.ts';
import { appVersionLine } from '../profile/appVersion.ts';
import { openMail } from './links.ts';
import { helpSheet } from './helpSheet.ts';
import type { DataPrivacyInput, HelpAboutInput, LearningPreferencesInput } from '../look/settings/settingsLookModel.ts';

/** Said under the three levels when the disk refused the change; the old level stays chosen. */
export const CORRECTIONS_SAVE_TROUBLE = 'Your phone did not save that. Your tutor keeps the old setting, and you can try again.';

/** Corrections: the stored level, written only once the disk took it. */
export function useCorrectionsLookData() {
  const { profile, update } = useProfile();
  const [trouble, setTrouble] = useState<string | null>(null);
  const choose = (value: Strictness) => {
    const next = withStrictness(profile, value);
    setTrouble(null);
    void saveProfile(next).then((ok) => { if (ok) update(next); else setTrouble(CORRECTIONS_SAVE_TROUBLE); }, () => setTrouble(CORRECTIONS_SAVE_TROUBLE));
  };
  return { stored: strictnessOf(profile), trouble, choose };
}

export function useLearningPreferencesLookData() {
  const { profile, update } = useProfile();
  const { voiceSpeed, onVoiceSpeed } = useVoiceSpeed();
  const stated = practicePreferencesOf(profile).level;
  const goal = goalOf(profile);
  const daily = goalChoiceOf(dailyGoalOf(profile));
  const input: LearningPreferencesInput = {
    intro: LEARNING_PREFERENCES_INTRO,
    goal: GOAL_CHOICES.find((c) => c.key === daily)?.title ?? GOAL_CHOICES[0]!.title,
    goalLine: goalLine(profile),
    correction: STRICTNESS_OPTIONS.find((o) => o.value === strictnessOf(profile))?.label,
    pace: paceOf(profile) === 'slow',
    voiceSlower: voiceSpeedSwitchFor(voiceSpeed, profile),
    typing: prefersTyping(profile),
    learningFor: onboardingGoalTitle(goal),
    startingPoint: statedLevelTitle(stated),
  };
  return {
    input, daily, goal, stated,
    chooseDaily: (minutes: Parameters<typeof withDailyGoal>[1]) => update(withDailyGoal(profile, minutes)),
    chooseGoal: (key: Parameters<typeof withOnboardingGoal>[1]) => update(withOnboardingGoal(profile, key)),
    chooseStated: (key: Parameters<typeof withStatedLevel>[1]) => update(withStatedLevel(profile, key)),
    flip: (key: string, next: boolean) => {
      if (key === 'pace') update(withPace(profile, next ? 'slow' : 'normal'));
      if (key === 'voiceSlower') onVoiceSpeed(next ? 'slower' : 'normal');
      if (key === 'typing') update(withPreferTyping(profile, next));
    },
  };
}

export function useDataPrivacyLookData() {
  const { user, adapter } = useAuth();
  const { profile } = useProfile();
  const [consent, setConsent] = useState<boolean | null>(null);
  const [consentTrouble, setConsentTrouble] = useState<string | null>(null);
  const [speech, setSpeech] = useState<boolean | null>(null);
  const [speechTrouble, setSpeechTrouble] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportTrouble, setExportTrouble] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [asking, setAsking] = useState(false);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    void loadConsent().then((c) => { if (!cancelled) setConsent(analyticsAllowed(c)); }).catch(() => { if (!cancelled) setConsent(false); });
    if (SPEECH_DATASET_ENABLED) void loadSpeechConsent().then((s) => { if (!cancelled) setSpeech(speechConsentGranted(s)); }).catch(() => { if (!cancelled) setSpeech(false); });
    return () => { cancelled = true; };
  }, []));

  const flipConsent = (next: boolean) => {
    setConsent(next); setConsentTrouble(null);
    const back = () => { setConsent(!next); setConsentTrouble(CONSENT_SAVE_TROUBLE); };
    void saveConsent({ allowed: next }).then((ack) => { if (ack === 'failed') back(); }).catch(back);
  };
  const flipSpeech = (next: boolean) => {
    setSpeech(next); setSpeechTrouble(null);
    const back = () => { setSpeech(!next); setSpeechTrouble(SPEECH_CONSENT_SAVE_TROUBLE); };
    void saveSpeechConsent({ allowed: next, version: SPEECH_CONSENT_VERSION }).then((ack) => { if (ack === 'failed') back(); }).catch(back);
  };
  const hasPassword = user?.provider === 'password';
  const prepare = (secret?: string) => {
    if (!user || exporting) return;
    const owner = scopeGeneration();
    setExporting(true); setExportTrouble(null);
    const requested = downloadVerifiedAccountData(user, adapter, secret);
    setPassword('');
    void requested.then((result) => {
      if (owner !== scopeGeneration()) return;
      if (!result.ok) setExportTrouble(result.message); else setAsking(false);
    }).finally(() => { if (owner === scopeGeneration()) setExporting(false); });
  };

  const input: DataPrivacyInput = {
    tutor: tutorNameOf(profile),
    consent: { on: consent === true, saving: false, trouble: consentTrouble },
    speech: SPEECH_DATASET_ENABLED ? { title: SPEECH_CONSENT_LABEL, detail: SPEECH_CONSENT_SUB, on: speech === true, saving: false, trouble: speechTrouble } : null,
    exporting, exportTrouble: asking ? null : exportTrouble,
    footer: `${PRIVACY_INTRO} ${privacyNote()}`,
  };
  return {
    input,
    flip: (key: string, next: boolean) => { if (key === 'consent') flipConsent(next); if (key === 'speech') flipSpeech(next); },
    download: {
      open: asking, hasPassword, password, setPassword, busy: exporting, trouble: exportTrouble,
      provider: user?.provider === 'apple' ? 'Apple' : 'Google',
      ask: () => {
        if (!user || exporting) return;
        if (adapter.kind === 'mock') { prepare(); return; }
        setPassword(''); setExportTrouble(null); setAsking(true);
      },
      verify: () => prepare(hasPassword ? password : undefined),
      close: () => { setPassword(''); setExportTrouble(null); setAsking(false); },
    },
  };
}

export function useHelpAboutLookData() {
  const contact = contactRow();
  const [trouble, setTrouble] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const input: HelpAboutInput = {
    contact: contact?.address ?? null, contactTrouble: open ? null : trouble,
    version: appVersionLine(Constants.expoConfig?.version), company: companyLine(),
  };
  return {
    input,
    help: {
      open, trouble,
      view: contact ? helpSheet(Platform.OS === 'web', contact.address) : null,
      show: () => { setTrouble(null); setOpen(true); },
      close: () => { setTrouble(null); setOpen(false); },
      write: () => {
        if (!contact) return;
        setTrouble(null);
        void openMail(contact.address).then((outcome) => { if (outcome !== 'done') setTrouble(LINK_TROUBLE); });
      },
    },
  };
}
