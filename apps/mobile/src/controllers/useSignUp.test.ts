import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signUpActions, type SignUpDeps } from './signUpActions.ts';

function harness(over: Partial<SignUpDeps> = {}, adapterOver: Record<string, unknown> = {}) {
  const state: Record<string, unknown> = {};
  const calls: string[] = [];
  const set = (name: string) => (value: unknown) => { state[name] = value; };
  const adapter = {
    signUpWithPassword: async (email: string) => { calls.push(`signup:${email}`); return { ok: true as const }; },
    resendConfirmation: async (email: string) => { calls.push(`resend:${email}`); return { ok: true as const }; },
    signInWithGoogle: async () => { calls.push('google'); return { ok: true as const }; },
    signInWithApple: async () => { calls.push('apple'); return { ok: true as const }; },
    ...adapterOver,
  };
  const deps: SignUpDeps = {
    adapter: adapter as unknown as SignUpDeps['adapter'],
    keyboard: { dismiss: () => {} },
    email: ' new@example.com ', password: 'long enough', busy: false, formOk: false,
    alive: { current: true }, requestRunning: { current: false },
    validateForm: () => true,
    setFormMessage: set('formMessage'), setProviderMessage: set('providerMessage'), setFormOk: set('formOk'),
    setPending: set('pending'), setResending: set('resending'),
    ...over,
  };
  return { deps, actions: signUpActions({ ...deps }), state, calls };
}

test('sign-up stops before the adapter when terms are refused', async () => {
  for (const action of ['submit', 'google', 'apple'] as const) {
    const h = harness({ onTermsAccepted: () => false });
    await h.actions[action]();
    assert.deepEqual(h.calls, [], action);
    assert.equal(h.state.pending, null);
    assert.equal(h.deps.requestRunning.current, false);
  }
});

test('sign-up stops when the form is not valid', async () => {
  const h = harness({ validateForm: () => false });
  await h.actions.submit();
  assert.deepEqual(h.calls, []);
});

test('confirmation-pending message sets formOk', async () => {
  const h = harness({}, { signUpWithPassword: async () => ({ ok: true, message: 'Check your inbox.' }) });
  await h.actions.submit();
  assert.equal(h.state.formOk, true);
  assert.equal(h.state.formMessage, 'Check your inbox.');
});

test('a plain success sets no message and no formOk', async () => {
  const h = harness();
  await h.actions.submit();
  assert.deepEqual(h.calls, ['signup:new@example.com']);
  assert.equal(h.state.formOk, undefined);
});

test('a refusal shows the adapter message', async () => {
  const h = harness({}, { signUpWithPassword: async () => ({ ok: false, message: 'Taken.' }) });
  await h.actions.submit();
  assert.equal(h.state.formOk, false);
  assert.equal(h.state.formMessage, 'Taken.');
});

test('resend only when formOk and the adapter can resend', async () => {
  const notOk = harness();
  await notOk.actions.resend();
  assert.deepEqual(notOk.calls, []);
  const missing = harness({ formOk: true }, { resendConfirmation: undefined });
  await missing.actions.resend();
  assert.deepEqual(missing.calls, []);
  const ok = harness({ formOk: true });
  await ok.actions.resend();
  assert.deepEqual(ok.calls, ['resend:new@example.com']);
  assert.equal(ok.state.formMessage, 'Check your email for a confirmation link.');
  assert.equal(ok.state.resending, false);
});

test('provider failure goes to providerMessage', async () => {
  const h = harness({}, { signInWithGoogle: async () => ({ ok: false, message: 'No.' }) });
  await h.actions.google();
  assert.equal(h.state.providerMessage, 'No.');
});

test('one request at a time on sign-up', async () => {
  const h = harness({ requestRunning: { current: true } });
  await h.actions.submit(); await h.actions.google(); await h.actions.apple();
  assert.deepEqual(h.calls, []);
});
