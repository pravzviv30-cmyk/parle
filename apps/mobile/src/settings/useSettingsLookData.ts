/**
 * What the new-look Settings reads and writes (stage 6 S7b). The same calls
 * `SettingsScreen.tsx` makes for these rows, kept outside `look/` because they
 * reach stores, the platform and auth (look/importBan.test.ts). No behaviour
 * change: the reads on focus and on the walk back (F231, F492), the reminder's
 * owner checks and honest rollbacks, the switches that move back when the disk
 * refuses, the trial reminder, and sign-out asked first (F938).
 */
import { useCallback, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/useAuth.tsx';
import { useProfile } from '../app/ProfileContext.tsx';
import { withName } from '../profile/store.ts';
import { tutorNameOf } from '../tutor/tutorName.ts';
import { STRICTNESS_OPTIONS, strictnessOf } from '../tutor/strictness.ts';
import { useMainAppearance } from '../main/MainAppearance.tsx';
import { DARK_MODE_ENABLED } from '../main/appearanceModel.ts';
import { loadHapticPreference, setHapticPreference } from '../motion/hapticPreference.ts';
import { loadTapToSendPreference, setTapToSendPreference } from '../live/tapToSendPreference.ts';
import { loadSoundPreference, setSoundPreference } from '../sound/soundPreference.ts';
import { activeUserId, scopeGeneration } from '../storage/scope.ts';
import { useTrialReminder } from '../reminders/useTrialReminder.ts';
import { askReminderPermission, REMINDERS_AVAILABLE, reminderPermission } from '../reminders/schedule.ts';
import { trialReminderRowView, trialReminderTap } from '../reminders/trialReminder.ts';
import { trialReminderState } from '../reminders/trialReminderSync.ts';
import { reminderChoice, reminderRow, smartGloss, talkDaysLine, talkDaysPicked, talkDaysValue, TALK_DAYS_COPY, type ClockTime, type ReminderMode, type StoredReminder } from '../reminders/reminder.ts';
import { loadReminder, saveReminder } from '../reminders/store.ts';
import { chooseTalkDays, replanReminders, smartReminderTime, talkDaysOffered } from '../reminders/ReminderPlanner.tsx';
import { displayPreferenceLabel } from './displayModel.ts';
import { flushBeforeSignOut, pendingAtSignOut, SIGN_OUT_CONFIRM, signOutBody, signOutStep, SIGN_OUT_FLUSH_MS, type SignOutEvent, type SignOutSheet } from './signOutConfirm.ts';
import { freeTimeLine, planRow, showTrialReminder } from './profileView.ts';
import { usePlanStatus } from './usePlanStatus.ts';
import { phoneRows, type PhonePermission, type PhonePermissionKey } from './phone.ts';
import { PHONE_SETTINGS_AVAILABLE, microphonePermission, openPhoneSettings } from './phoneSettings.ts';
import { talkDayPress, talkDaysCanSave, talkDaysOn, talkDaysRowShown } from './talkDays.ts';
import { CONSENT_SAVE_TROUBLE, LINK_TROUBLE } from './sections.ts';
import type { SettingsLookInput, SettingsTarget, SwitchKey, Toggle } from '../look/settings/settingsLookModel.ts';

/** The old Settings' three refusals, word for word (SettingsScreen.tsx). */
export const REMINDER_SAVE_TROUBLE = 'Your phone did not save that. The reminder is unchanged, and you can try again.';
export const REMINDER_SCHEDULE_TROUBLE = 'Your phone would not change the reminder just now. You can try again.';
export const PREFERENCE_TROUBLE = 'That preference could not be saved. Try again.';

type Owner = { scope: number; userId: string | null };

/** A device preference switch: moves first, moves back when the disk refuses (the old Haptic, Sound and Tap to send). */
function usePreference(load: () => Promise<boolean>, save: (v: boolean) => Promise<boolean>, initial: boolean) {
  const [on, setOn] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const flip = (next: boolean) => {
    if (saving) return;
    setSaving(true);
    const previous = on;
    setOn(next);
    void save(next).then((saved) => { setSaving(false); setTrouble(saved ? null : PREFERENCE_TROUBLE); if (!saved) setOn(previous); });
  };
  return { toggle: { on, saving, trouble } as Toggle, flip, read: () => load(), set: setOn };
}

export function useSettingsLookData(onSignOut: () => void) {
  const { user } = useAuth();
  const { profile, update } = useProfile();
  const appearance = useMainAppearance();
  const plan = usePlanStatus();
  const trial = useTrialReminder();
  const tapToSend = usePreference(loadTapToSendPreference, setTapToSendPreference, false);
  const haptics = usePreference(loadHapticPreference, setHapticPreference, true);
  const sound = usePreference(loadSoundPreference, setSoundPreference, true);

  const [signOutSheet, setSignOutSheet] = useState<SignOutSheet>({ open: false, signOut: false });
  const [signOutText, setSignOutText] = useState<string>(SIGN_OUT_CONFIRM.body);
  const stepSignOut = async (event: SignOutEvent) => {
    if (event === 'ask') setSignOutText(signOutBody(pendingAtSignOut(), user?.provider));
    const next = signOutStep(signOutSheet, event);
    if (next === signOutSheet) return;
    setSignOutSheet(next);
    if (!next.signOut || signOutSheet.signOut) return;
    await flushBeforeSignOut();
    onSignOut();
    setTimeout(() => setSignOutSheet((state) => signOutStep(state, 'done')), SIGN_OUT_FLUSH_MS);
  };

  const [microphone, setMicrophone] = useState<PhonePermission | null>(null);
  const [notifications, setNotifications] = useState<PhonePermission | null>(null);
  const [stored, setStored] = useState<StoredReminder | null>(null);
  const [storedOwner, setStoredOwner] = useState<Owner | null>(null);
  const [unreadOwner, setUnreadOwner] = useState<Owner | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderTrouble, setReminderTrouble] = useState<string | null>(null);
  const [smartTime, setSmartTime] = useState<ClockTime | null>(null);
  const [phoneTrouble, setPhoneTrouble] = useState<string | null>(null);
  const [talkDraft, setTalkDraft] = useState<number[]>([]);
  const [talkLimit, setTalkLimit] = useState(false);
  const [talkBusy, setTalkBusy] = useState(false);
  const [trialPending, setTrialPending] = useState<boolean | null>(null);
  const [trialTrouble, setTrialTrouble] = useState<string | null>(null);

  // SettingsScreen.tsx's focus read, for the rows drawn here.
  useFocusEffect(useCallback(() => {
    let cancelled = false;
    void tapToSend.read().then((v) => { if (!cancelled) tapToSend.set(v); });
    void haptics.read().then((v) => { if (!cancelled) haptics.set(v); });
    void sound.read().then((v) => { if (!cancelled) sound.set(v); });
    const owner = { scope: scopeGeneration(), userId: user?.id ?? null };
    const same = () => !cancelled && owner.scope === scopeGeneration() && owner.userId === activeUserId();
    setStoredOwner(null); setUnreadOwner(null); setReminderBusy(false); setReminderTrouble(null);
    const readPhone = () => {
      void Promise.all([microphonePermission(), reminderPermission()])
        .then(([mic, notify]) => { if (!cancelled) { setMicrophone(mic); setNotifications(notify); } })
        .catch(() => {});
    };
    readPhone();
    const foreground = AppState.addEventListener('change', (next) => { if (next === 'active') readPhone(); });
    if (user) {
      void Promise.resolve().then(() => loadReminder({ strict: true }))
        .then((saved) => { if (same()) { setStored(saved); setStoredOwner(owner); } })
        .catch(() => { if (same()) setUnreadOwner(owner); });
      void smartReminderTime().then((time) => { if (same()) setSmartTime(time); }).catch(() => {});
    }
    return () => { cancelled = true; foreground.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, attempt]));

  const scope = scopeGeneration();
  const userId = user?.id ?? null;
  const owned = storedOwner?.scope === scope && storedOwner.userId === userId && storedOwner.userId === activeUserId();
  const unread = unreadOwner?.scope === scope && unreadOwner.userId === userId && unreadOwner.userId === activeUserId();
  const ownsNow = () => owned && storedOwner!.scope === scopeGeneration() && storedOwner!.userId === activeUserId();
  const row = notifications === null || !owned ? null : reminderRow(stored, notifications);
  const chosen = reminderChoice(owned ? stored?.time : undefined);
  const reminders = REMINDERS_AVAILABLE && row !== null;
  const unknown = REMINDERS_AVAILABLE && notifications !== null && !owned;

  /** Write a wanted reminder through the planner, putting the disk back if the phone refused (SettingsScreen.tsx). */
  const writeReminder = async (wanted: StoredReminder, reverted: StoredReminder): Promise<boolean> => {
    const ack = await saveReminder(wanted);
    if (!ownsNow()) return false;
    if (ack === 'failed') { setReminderTrouble(REMINDER_SAVE_TROUBLE); return false; }
    const outcome = await replanReminders({ choice: wanted });
    if (!ownsNow()) return false;
    if (outcome === 'failed') {
      await saveReminder(reverted);
      if (ownsNow()) setReminderTrouble(REMINDER_SCHEDULE_TROUBLE);
      return false;
    }
    setStored(wanted);
    return true;
  };

  const toggleReminder = (next: boolean) => {
    if (row === null || reminderBusy || !ownsNow()) return;
    setReminderBusy(true);
    setReminderTrouble(null);
    void (row.asks ? askReminderPermission() : reminderPermission())
      .then(async (fresh) => {
        if (!ownsNow()) return;
        setNotifications(fresh);
        const honest = reminderRow({ enabled: next, time: chosen.value }, fresh);
        await writeReminder({ ...stored, enabled: honest.on, time: chosen.value, paused: false }, { ...stored, enabled: row.on, time: chosen.value });
      })
      .catch(() => { if (ownsNow()) setReminderTrouble(REMINDER_SAVE_TROUBLE); })
      .finally(() => { if (ownsNow()) setReminderBusy(false); });
  };

  /** The sheet's Save: true once the phone took it, so the sheet closes; false keeps it open with the line. */
  const chooseReminderTime = async (value: ReminderMode): Promise<boolean> => {
    if (row === null || reminderBusy || !ownsNow()) return false;
    setReminderBusy(true);
    setReminderTrouble(null);
    try {
      const fresh = await reminderPermission();
      if (!ownsNow()) return false;
      setNotifications(fresh);
      const honest = reminderRow({ enabled: true, time: value }, fresh);
      return await writeReminder({ ...stored, enabled: honest.on, time: value, paused: false }, { ...stored, enabled: row.on, time: chosen.value });
    } catch {
      if (ownsNow()) setReminderTrouble(REMINDER_SAVE_TROUBLE);
      return false;
    } finally {
      if (ownsNow()) setReminderBusy(false);
    }
  };

  /** True once the days took, so the sheet closes (SettingsScreen.tsx); false keeps it open with the line. */
  const saveTalkDays = (off: boolean): Promise<boolean> => {
    const days = off ? [] : talkDraft;
    if (!ownsNow() || talkBusy) return Promise.resolve(false);
    setTalkBusy(true);
    setReminderTrouble(null);
    return chooseTalkDays(days, tutorNameOf(profile))
      .then((outcome) => {
        if (!ownsNow()) return false;
        if (outcome === 'failed') {
          setReminderTrouble(REMINDER_SCHEDULE_TROUBLE);
          void loadReminder({ strict: true }).then((saved) => { if (ownsNow()) setStored(saved); }).catch(() => {});
          return false;
        }
        setStored((was) => (was === null ? was : { ...was, talkDays: [...days] }));
        return true;
      })
      .catch(() => { if (ownsNow()) setReminderTrouble(REMINDER_SAVE_TROUBLE); return false; })
      .finally(() => setTalkBusy(false));
  };

  const trialView = trialReminderRowView({ enabled: trial.enabled, permission: trial.permission, available: trial.available });
  const flipTrial = (next: boolean) => {
    if (trialPending !== null) return;
    const tap = trialReminderTap({ next, permission: trial.permission });
    if (tap === 'blocked') return;
    setTrialPending(next);
    setTrialTrouble(null);
    void (async () => {
      if (tap === 'ask') { await askReminderPermission(); await trial.refresh(); }
      await trial.setEnabled(next);
      const fresh = await trialReminderState();
      if (fresh.enabled !== next) setTrialTrouble(CONSENT_SAVE_TROUBLE);
    })().catch(() => setTrialTrouble(CONSENT_SAVE_TROUBLE)).finally(() => setTrialPending(null));
  };

  const walkToPhoneSettings = (onTrouble: (line: string) => void) => {
    void openPhoneSettings().then((outcome) => { if (outcome !== 'done') onTrouble(LINK_TROUBLE); });
  };

  const planView = planRow(plan.view);
  const planKnown = plan.view !== null && plan.view.known;
  const tutor = tutorNameOf(profile);
  const phone = phoneRows({ microphone, notifications, available: PHONE_SETTINGS_AVAILABLE });
  const input: SettingsLookInput = {
    plan: { label: planKnown ? planView.label : null, sub: planKnown ? null : planView.sub, freeTime: freeTimeLine(plan.view) },
    name: profile.name ?? null, email: user?.email ?? null, demo: user?.provider === 'mock', tutor,
    correction: STRICTNESS_OPTIONS.find((o) => o.value === strictnessOf(profile))?.label,
    tapToSend: tapToSend.toggle,
    reminder: reminders && row !== null
      ? { status: 'ready', on: row.on, value: row.value, note: row.note, time: chosen.label,
        talkDays: talkDaysRowShown(row, talkDaysOffered()) ? talkDaysValue(stored?.talkDays) : null, trouble: reminderTrouble }
      : { status: unknown ? (unread ? 'unread' : 'checking') : 'none', on: false, value: '', note: '', time: null, talkDays: null, trouble: null },
    trial: showTrialReminder({ available: trial.available, onRecord: trial.onRecord })
      ? { on: trialPending ?? trialView.value, saving: trialPending !== null, trouble: trialTrouble, detail: trialView.sub, blocked: trialView.blocked } : null,
    phone: phone.map((p) => ({ key: p.key, label: p.label, sub: phoneTrouble ?? p.sub })),
    appearance: {
      display: DARK_MODE_ENABLED ? displayPreferenceLabel(appearance.preference) : null,
      haptics: haptics.toggle, sound: sound.toggle,
    },
  };

  return {
    input,
    name: profile.name ?? '',
    saveName: (next: string) => update(withName(profile, next)),
    reminderMode: chosen.value,
    smartGloss: smartGloss(smartTime),
    reminderTrouble: owned ? reminderTrouble : null,
    clearReminderTrouble: () => setReminderTrouble(null),
    chooseReminderTime,
    reminderBusy,
    signOut: {
      open: signOutSheet.open, busy: signOutSheet.signOut, body: signOutText,
      ask: (): void => { void stepSignOut('ask'); }, dismiss: (): void => { void stepSignOut('dismiss'); }, leave: (): void => { void stepSignOut('leave'); },
    },
    talkDays: {
      open: () => { setTalkDraft(talkDaysPicked(stored?.talkDays)); setTalkLimit(false); setReminderTrouble(null); },
      draft: talkDraft as readonly number[],
      press: (day: number) => {
        const next = talkDayPress(talkDraft, day);
        setTalkDraft(next.picked); setTalkLimit(next.limitTapped);
        AccessibilityInfo.announceForAccessibility(next.said);
      },
      line: talkDaysLine(talkDraft, talkLimit, TALK_DAYS_COPY.noneSettings),
      canSave: talkDaysCanSave(talkDraft, talkBusy), busy: talkBusy, on: talkDaysOn(stored?.talkDays),
      save: saveTalkDays,
    },
    appearance: { preference: appearance.preference, setPreference: appearance.setPreference, error: appearance.error ?? null },
    flip: (key: SwitchKey, next: boolean) => {
      switch (key) {
        case 'tapToSend': tapToSend.flip(next); return;
        case 'haptics': haptics.flip(next); return;
        case 'sound': sound.flip(next); return;
        case 'reminder': toggleReminder(next); return;
        case 'trial': flipTrial(next); return;
        default:
      }
    },
    open: (target: SettingsTarget) => {
      if (target === 'reminderRetry') { setAttempt((a) => a + 1); return; }
      if (target === 'trialSettings') { setTrialTrouble(null); walkToPhoneSettings(setTrialTrouble); return; }
      if (target.startsWith('phone:')) { setPhoneTrouble(null); walkToPhoneSettings(setPhoneTrouble); void (target as `phone:${PhonePermissionKey}`); }
    },
  };
}

export type SettingsLook = ReturnType<typeof useSettingsLookData>;
