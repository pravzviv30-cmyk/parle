/**
 * The guest hand-off's logic, shared by the view that draws it
 * (onboarding/GuestAccountHandoff.tsx today, a look/ view later).
 *
 * Keeping the practice and finishing the hand-off are one-way doors: once the
 * guest practice is claimed and settled, and once the welcome's Continue runs,
 * there is no way back. Every guard that makes them run once lives here:
 * `operation` (one at a time), `finished` (never twice), `mounted` and the
 * storage scope generation (nothing written into a screen or account that has
 * moved on). `guestHandoffActions` takes every dependency injected, so the
 * tests run the real bodies with fakes; `useGuestHandoff` wires the real ones.
 */
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { phraseKeyOf } from '@luvani/core';
import { useAuth } from '../auth/useAuth.tsx';
import { markWelcomeSeen, welcomePending } from '../onboarding/arrival.ts';
import { loadGuestPractice, type GuestPractice } from '../onboarding/guestPractice.ts';
import type { PreAccountOnboardingDraft } from '../onboarding/preAccountDraft.ts';
import { useLaunchHold } from '../launch/useLaunch.ts';
import type { BillingStatus } from '../purchases/billingStatus.ts';
import { guestHandoffActions } from './guestHandoffActions.ts';
import { scopeGeneration, activeUserId, userKey, writeInUserScope } from '../storage/scope.ts';
import { claimGuestPractice, adoptGuestUsage, clearGuestPractice } from '../onboarding/guestPractice.ts';
import { loadConversationPackForLearner } from '../conversationPacks/store.ts';
import { savedPhraseTasks, keptPhrase } from '../onboarding/guestProgress.ts';
import { scenePhrasebookEntries, GuestClaimRefused, claimRefusalIsFinal } from '../onboarding/guestScene.ts';
import { addPhrases } from '../review/store.ts';
import { publishCelebrations, celebrationKey } from '../celebrate/events.ts';
import { settleGuestHandoff } from '../game/guestHandoff.ts';
import { loadArrival, saveArrival } from '../onboarding/arrival.ts';
import { fetchBillingStatus } from '../purchases/client.ts';
import { LearnerError, errorCopy } from '../copy/errorCopy.ts';
import { guestPracticeCompletes } from '../wall/launchWall.ts';
import { markConversationDone } from '../wall/launchWallSeen.ts';

export const real = { AsyncStorage, phraseKeyOf, scopeGeneration, activeUserId, userKey, writeInUserScope, claimGuestPractice, adoptGuestUsage, clearGuestPractice, loadConversationPackForLearner, savedPhraseTasks, keptPhrase, scenePhrasebookEntries, GuestClaimRefused, claimRefusalIsFinal, addPhrases, publishCelebrations, celebrationKey, settleGuestHandoff, loadArrival, saveArrival, fetchBillingStatus, LearnerError, errorCopy, guestPracticeCompletes, markConversationDone };

export function useGuestHandoff({ draft, onDone, newlyCreated = false, onWelcomeDone }: {
  draft: PreAccountOnboardingDraft | null;
  onDone: (kept: boolean, showFirstRunOffer?: boolean) => void;
  newlyCreated?: boolean;
  onWelcomeDone?: () => void;
}) {
  const { user, adapter } = useAuth();
  const [guest, setGuest] = useState<GuestPractice | null | undefined>(undefined);
  const [readError, setReadError] = useState(false);
  const [readAttempt, setReadAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);
  // The server's answer about the account, read once the practice is saved.
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [saved, setSaved] = useState(false);
  const [welcoming, setWelcoming] = useState(false);
  const [resumeAdoption, setResumeAdoption] = useState(false);
  const [welcomeLeaving, setWelcomeLeaving] = useState(false);
  const autoStarted = useRef(false);
  const autoFinished = useRef(false);
  const operation = useRef(false);
  const finished = useRef(false);
  const mounted = useRef(true);
  // Auth has completed, but this handoff still finishes the original guest
  // journey. Keep its conditional route when App clears the consumed draft.
  const journey = useRef(draft);
  if (journey.current === null && guest) journey.current = guest.plan;
  useEffect(() => {
    mounted.current = true;
    let active = true;
    setReadError(false);
    void Promise.all([loadGuestPractice(true), loadArrival()]).then(([value, arrival]) => {
      if (active) {
        if (welcomePending(value !== null, arrival, newlyCreated)) setWelcoming(true);
        if (value?.live?.sessionId === arrival?.sessionId && arrival && !arrival.welcomeSeen) setResumeAdoption(true);
        if (value === null && newlyCreated && arrival?.welcomeSeen) onWelcomeDone?.();
        setGuest(value);
      }
    }).catch(() => { if (active) { setReadError(true); setError('Your saved practice could not be read. Try again. Your progress has not been removed.'); } });
    return () => {
      active = false;
      mounted.current = false;
    };
  }, [readAttempt]);
  // Founder decision 18 (F926): the receipt is written as soon as the welcome
  // is drawn, so a reload before Continue never shows it again. The reload
  // then takes the reader's welcomeSeen path above, which finishes the same
  // way Continue does (onWelcomeDone).
  useEffect(() => { if (!welcoming) return; void markWelcomeSeen().catch(() => undefined); }, [welcoming]);
  // Reading the guest's practice draws a blank, so the launch screen stays up
  // over it. Above both returns, so the hook runs on every render.
  useLaunchHold(guest === undefined && !readError);
  const { keep, finish, continueWelcome, signOut } = guestHandoffActions({
    ...real, user, adapter, guest, saved, newlyCreated, resumeAdoption, operation, finished, mounted,
    setBusy, setError, setRemaining, setSaved, setGuest, setStatus, setWelcoming, setWelcomeLeaving, onDone,
  });
  useEffect(() => {
    if ((!newlyCreated && !resumeAdoption) || guest === undefined || busy || autoStarted.current) return;
    autoStarted.current = true;
    if (guest === null) { /* The durable arrival reader decides whether welcome is pending. */ }
    else void keep();
  }, [newlyCreated, resumeAdoption, guest, busy]);
  useEffect(() => {
    if ((newlyCreated || resumeAdoption) && saved && !busy && guest !== null && guest !== undefined && !autoFinished.current) {
      autoFinished.current = true;
      void finish();
    }
  }, [newlyCreated, resumeAdoption, saved, busy, guest]);
  return {
    user, guest, readError, busy, error, remaining, status, saved, welcoming, welcomeLeaving, journey,
    setWelcoming, retryRead: () => setReadAttempt(n => n + 1), keep, finish, continueWelcome, signOut,
  };
}
