import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { guestHandoffActions } from './guestHandoffActions.ts';
import { LearnerError, errorCopy } from '../copy/errorCopy.ts';
import { GuestClaimRefused, claimRefusalIsFinal, scenePhrasebookEntries } from '../onboarding/guestScene.ts';
import { guestPracticeCompletes } from '../wall/launchWall.ts';
import { phraseKeyOf } from '@luvani/core';

function world(over: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const state: Record<string, unknown> = { error: '', busy: false, saved: false };
  let settle: () => Promise<{ ack: string }> = async () => ({ ack: 'durable' });
  const d = {
    user: { id: 'u1', email: 'a@b.c' }, adapter: { signOut: async () => { calls.push('signout'); } },
    guest: { token: 't', attempts: [], kept: false, finishedAt: [], live: null }, saved: false, newlyCreated: false, resumeAdoption: false,
    operation: { current: false }, finished: { current: false }, mounted: { current: true },
    setBusy: (v: boolean) => { state.busy = v; }, setError: (v: string) => { state.error = v; }, setRemaining: (v: unknown) => { state.remaining = v; },
    setSaved: (v: boolean) => { state.saved = v; calls.push('saved'); }, setGuest: (v: unknown) => { state.guest = v; }, setStatus: () => {},
    setWelcoming: (v: boolean) => { state.welcoming = v; }, setWelcomeLeaving: (v: boolean) => { state.leaving = v; },
    onDone: (kept: boolean) => calls.push(kept ? 'done-kept' : 'done-fresh'),
    scopeGeneration: () => 1, activeUserId: () => 'u1',
    claimGuestPractice: async () => { calls.push('claim'); return { secondsRemaining: 60, sceneTurns: [] }; },
    adoptGuestUsage: async () => { calls.push('adopt'); return 60; },
    loadConversationPackForLearner: async () => ({ ok: true, pack: null }),
    savedPhraseTasks: () => [], keptPhrase: () => '', scenePhrasebookEntries,
    addPhrases: async () => { calls.push('phrases'); return 'durable'; },
    phraseKeyOf, publishCelebrations: () => calls.push('toast'), celebrationKey: { saved: (k: string) => k },
    userKey: (k: string) => k, writeInUserScope: async (_o: number, work: () => Promise<void>) => { await work(); return true; },
    AsyncStorage: { setItem: async () => { calls.push('practice'); } },
    settleGuestHandoff: async () => { calls.push('settle'); return settle(); },
    loadArrival: async () => null, saveArrival: async (v: unknown) => { calls.push('arrival'); state.arrival = v; },
    fetchBillingStatus: async () => null, clearGuestPractice: async () => { calls.push('clear'); },
    GuestClaimRefused, claimRefusalIsFinal, LearnerError, errorCopy, guestPracticeCompletes,
    markConversationDone: async () => { calls.push('conversation-done'); return true; },
    ...over,
  };
  return { d, calls, state, failSettle: () => { settle = async () => ({ ack: 'failed' }); } };
}

describe('the guest hand-off controller', () => {
  test('keep runs its steps in order and settles once', async () => {
    const w = world();
    await guestHandoffActions(w.d as never).keep();
    assert.deepEqual(w.calls, ['claim', 'phrases', 'practice', 'settle', 'saved']);
    assert.equal(w.state.remaining, 60);
    assert.equal(w.state.busy, false);
  });
  test('a second keep while the first runs does nothing', async () => {
    const w = world();
    const a = guestHandoffActions(w.d as never);
    const first = a.keep();
    await a.keep();
    await first;
    assert.equal(w.calls.filter((c) => c === 'claim').length, 1);
    assert.equal(w.calls.filter((c) => c === 'settle').length, 1);
  });
  test('a failed settle shows today\'s message and is not kept', async () => {
    const w = world();
    w.failSettle();
    await guestHandoffActions(w.d as never).keep();
    assert.equal(w.state.error, 'Your practice could not be saved.');
    assert.ok(!w.calls.includes('saved'));
  });
  test('finish adopts usage once, clears guest practice and is done once', async () => {
    const w = world();
    const a = guestHandoffActions(w.d as never);
    await a.finish();
    await a.finish();
    assert.deepEqual(w.calls, ['adopt', 'clear', 'done-fresh']);
    assert.equal(w.state.guest, null);
  });
  test('the welcome Continue writes welcome-seen, then leaves', async () => {
    const w = world();
    await guestHandoffActions(w.d as never).continueWelcome();
    assert.deepEqual(w.state.arrival, { sessionId: 'account-welcome', finishedAt: [], streakSeen: true, welcomeSeen: true });
    assert.equal(w.state.leaving, true);
  });
  test('an unmounted or stale hand-off writes nothing to state', async () => {
    for (const over of [{ mounted: { current: false } }, { scopeGeneration: (() => { let n = 0; return () => ++n; })() }]) {
      const w = world(over);
      await guestHandoffActions(w.d as never).keep();
      await guestHandoffActions(w.d as never).finish();
      // Only the synchronous start (busy on, error cleared) is written; nothing after the await reaches state.
      assert.deepEqual(w.state, { error: '', busy: true, saved: false });
      assert.ok(!w.calls.includes('settle') && !w.calls.includes('done-fresh'));
    }
  });
  test('Sign out calls the adapter', async () => {
    const w = world();
    guestHandoffActions(w.d as never).signOut();
    assert.deepEqual(w.calls, ['signout']);
  });
});

describe('the views hold no account or storage logic', () => {
  test('the age gate and hand-off views reach auth, storage and purchases only through their controllers', async () => {
    const { readFileSync } = await import('node:fs');
    for (const view of ['../onboarding/GuestAccountHandoff.tsx', '../onboarding/AgeGateScreen.tsx']) {
      const source = readFileSync(new URL(view, import.meta.url), 'utf8');
      assert.doesNotMatch(source, /useAuth|adapter\.|AsyncStorage|from '\.\.\/(auth|storage|purchases)\/|guestPractice\.ts|arrival\.ts|useRef|useState/, view);
    }
  });
});
