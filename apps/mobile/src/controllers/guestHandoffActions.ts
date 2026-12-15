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
import type { useAuth } from '../auth/useAuth.tsx';
import type { GuestPractice } from '../onboarding/guestPractice.ts';
import type { BillingStatus } from '../purchases/billingStatus.ts';
import type { real } from './useGuestHandoff.ts';

type Ref<T> = { current: T };
type User = ReturnType<typeof useAuth>['user'];
type Adapter = ReturnType<typeof useAuth>['adapter'];
export type GuestHandoffDeps = typeof real & {
  user: User; adapter: Adapter; guest: GuestPractice | null | undefined; saved: boolean; newlyCreated: boolean; resumeAdoption: boolean;
  operation: Ref<boolean>; finished: Ref<boolean>; mounted: Ref<boolean>;
  setBusy: (value: boolean) => void; setError: (value: string) => void; setRemaining: (value: number | null) => void;
  setSaved: (value: boolean) => void; setGuest: (value: GuestPractice | null) => void; setStatus: (value: BillingStatus | null) => void;
  setWelcoming: (value: boolean) => void; setWelcomeLeaving: (value: boolean) => void;
  onDone: (kept: boolean, showFirstRunOffer?: boolean) => void;
};

/** The hand-off's actions, built from injected state and dependencies. Bodies moved verbatim from the view. */
export function guestHandoffActions(deps: GuestHandoffDeps) {
  const {
    user, adapter, guest, saved, newlyCreated, resumeAdoption, operation, finished, mounted,
    setBusy, setError, setRemaining, setSaved, setGuest, setStatus, setWelcoming, setWelcomeLeaving, onDone,
    scopeGeneration, activeUserId, claimGuestPractice, adoptGuestUsage, loadConversationPackForLearner,
    savedPhraseTasks, keptPhrase, scenePhrasebookEntries, addPhrases, phraseKeyOf, publishCelebrations, celebrationKey,
    userKey, writeInUserScope, AsyncStorage, settleGuestHandoff, loadArrival, saveArrival, fetchBillingStatus,
    clearGuestPractice, GuestClaimRefused, claimRefusalIsFinal, LearnerError, errorCopy, guestPracticeCompletes, markConversationDone
  } = deps;
  const keep = async () => {
    if (!user || operation.current || finished.current || !guest) return;
    operation.current = true;
    setBusy(true);
    setError('');
    const owner = scopeGeneration();
    const uid = user.id;
    try {
      const claim = await claimGuestPractice(guest, uid);
      const balance = claim.secondsRemaining;
      if (!mounted.current || owner !== scopeGeneration() || activeUserId() !== uid) return;
      // A café scene has no pack: its lines are the server's turn ids, mapped to the reviewed French.
      const scene = guest.live?.scene ? claim.sceneTurns : null;
      if (guest.live?.pack) {
        const linked = await loadConversationPackForLearner(user, adapter, guest.live.pack.id);
        if (!linked.ok || !linked.pack || linked.pack.sessionId !== guest.live.sessionId) throw new LearnerError('Your conversation is linked, but has not synced to this device yet. Try again.');
      }
      // Each accepted or kept reply's task, as its natural line, never the
      // learner's unchecked spelling (F757).
      const phrases = scene ? scenePhrasebookEntries(scene) : savedPhraseTasks(guest).map((task) => ({
        fr: keptPhrase(task),
        frWritten: null,
        en: task.meaning,
        enLiteral: null,
        register: 'courant' as const,
        note: null,
      }));
      if ((await addPhrases(phrases, { source: 'curated' })) !== 'durable')
        throw new LearnerError('Your phrase could not be saved. Try again.');
      // Said only now that the phrasebook write is durable: one toast for the
      // phrase kept last, keyed by the stored phrase, never the learner's text.
      const newest = phrases[phrases.length - 1];
      if (newest !== undefined && owner === scopeGeneration()) {
        const phraseKey = phraseKeyOf(newest.fr);
        publishCelebrations([{ type: 'phrase-saved', key: celebrationKey.saved(phraseKey), origin: 'account', at: Date.now(), data: { phraseKey } }]);
      }
      const key = userKey('onboarding-practice');
      if (
        !(await writeInUserScope(owner, () =>
          AsyncStorage.setItem(key, JSON.stringify({ ...guest, token: null, ...(scene && guest.live ? { live: { ...guest.live, sceneTurns: scene } } : {}) })),
        ))
      )
        throw new LearnerError('Your practice could not be saved.');
      // The guest's finished days become the account's, once, and day one
      // never lights a second time (F744). Nothing to record is not a failure.
      if ((await settleGuestHandoff(guest)).ack !== 'durable') throw new LearnerError('Your practice could not be saved.');
      if (!mounted.current || owner !== scopeGeneration() || activeUserId() !== uid) return;
      // Founder decision 4: a kept guest practice that ran to its end is the first completed conversation.
      if (guestPracticeCompletes(guest)) void markConversationDone();
      if (guest.live?.sessionId) {
        const arrival = await loadArrival();
        if (arrival?.sessionId !== guest.live.sessionId) await saveArrival({ sessionId: guest.live.sessionId,
          finishedAt: guest.live.outcome === 'completed' ? guest.finishedAt ?? [] : [], welcomeSeen: !newlyCreated, streakSeen: false });
      }
      // The card names the newest line the server confirmed, which is the one saved.
      if (scene && guest.live) setGuest({ ...guest, live: { ...guest.live, sceneTurns: scene } });
      setRemaining(balance);
      setSaved(true);
      // Free or on a plan: the server says, after the claim above has spent the
      // guest's seconds. Read in the background, so nothing waits on it; until
      // it answers, and if it cannot, the claim's own balance is said plainly.
      void fetchBillingStatus(uid).then((answer) => {
        if (mounted.current && owner === scopeGeneration() && activeUserId() === uid) setStatus(answer);
      });
    } catch (cause) {
      if (mounted.current && owner === scopeGeneration())
        setError(errorCopy(cause, 'Your practice could not be linked yet.'));
    } finally {
      operation.current = false;
      if (mounted.current && owner === scopeGeneration()) setBusy(false);
    }
  };
  const finish = async () => {
    if (!user || operation.current || finished.current || !guest) return;
    operation.current = true;
    const owner = scopeGeneration();
    setBusy(true);
    setError('');
    try {
      // The usage transfer is required even when the learner declines to import
      // their phrase. Declining an import cannot reset a one-time allowance.
      // A claim that can never succeed (kept by another account, or expired)
      // still lets Start fresh finish; anything else keeps the practice here.
      if (!saved) {
        try { await adoptGuestUsage(guest, user.id); }
        catch (cause) { if (!(cause instanceof GuestClaimRefused && claimRefusalIsFinal(cause.code))) throw cause; }
      }
      if (!mounted.current || owner !== scopeGeneration()) return;
      await clearGuestPractice();
      if (!mounted.current || owner !== scopeGeneration() || activeUserId() !== user.id) return;
      finished.current = true;
      if (newlyCreated || resumeAdoption) setWelcoming(true);
      setGuest(null);
      onDone(saved, !newlyCreated && !resumeAdoption);
    } catch {
      if (mounted.current && owner === scopeGeneration())
        setError('Your minutes could not be checked. Try again. Your practice is still here.');
    } finally {
      operation.current = false;
      if (mounted.current && owner === scopeGeneration()) setBusy(false);
    }
  };
  const continueWelcome = async () => {
    const arrival = await loadArrival();
    await saveArrival({ ...(arrival ?? { sessionId: 'account-welcome', finishedAt: [], streakSeen: true }), welcomeSeen: true });
    setWelcomeLeaving(true);
  };
  const signOut = () => {
    void adapter.signOut();
  };
  return { keep, finish, continueWelcome, signOut };
}

