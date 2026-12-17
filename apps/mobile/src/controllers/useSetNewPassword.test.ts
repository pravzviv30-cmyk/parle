import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setNewPasswordActions, type SetNewPasswordDeps } from './setNewPasswordActions.ts';

function harness(over: Partial<SetNewPasswordDeps> = {}, adapterOver: Record<string, unknown> = {}) {
  const state: Record<string, unknown> = {};
  const calls: string[] = [];
  let done = 0;
  const set = (name: string) => (value: unknown) => { state[name] = value; };
  const adapter = {
    signOut: async () => { calls.push('signOut'); },
    completePasswordReset: async () => { calls.push('complete'); return { ok: true as const }; },
    ...adapterOver,
  };
  const deps: SetNewPasswordDeps = {
    adapter: adapter as unknown as SetNewPasswordDeps['adapter'],
    keyboard: { dismiss: () => {} },
    password: 'a long enough phrase', confirm: 'a long enough phrase', busy: false, leaving: false,
    alive: { current: true }, running: { current: false }, onDone: () => { done += 1; },
    setPasswordError: set('passwordError'), setConfirmError: set('confirmError'), setFormMessage: set('formMessage'),
    setBusy: set('busy'), setLeaving: set('leaving'),
    ...over,
  };
  return { deps, actions: setNewPasswordActions(deps), state, calls, done: () => done };
}

test('completePasswordReset success calls onDone', async () => {
  const h = harness();
  await h.actions.submit();
  assert.deepEqual(h.calls, ['complete']);
  assert.equal(h.done(), 1);
  assert.equal(h.state.busy, false);
});

test('failure shows the adapter message', async () => {
  const h = harness({}, { completePasswordReset: async () => ({ ok: false, message: 'Too weak.' }) });
  await h.actions.submit();
  assert.equal(h.state.formMessage, 'Too weak.');
  assert.equal(h.done(), 0);
});

test('a missing completePasswordReset says it is not available', async () => {
  const h = harness({}, { completePasswordReset: undefined });
  await h.actions.submit();
  assert.equal(h.state.formMessage, 'Password reset is not available here.');
});

test('a throw shows the save failure line', async () => {
  const h = harness({}, { completePasswordReset: async () => { throw new Error('x'); } });
  await h.actions.submit();
  assert.equal(h.state.formMessage, 'Your password could not be saved. Please try again.');
});

test('mismatch and short password stop before the adapter', async () => {
  const h = harness({ password: 'short', confirm: 'other' });
  await h.actions.submit();
  assert.deepEqual(h.calls, []);
  assert.equal(h.state.confirmError, 'The two passwords are not the same yet.');
  assert.equal(typeof h.state.passwordError, 'string');
});

test('cancel signs out', async () => {
  const h = harness();
  await h.actions.cancel();
  assert.deepEqual(h.calls, ['signOut']);
  assert.equal(h.state.leaving, true);
  assert.equal(h.deps.running.current, false);
});

test('cancel failure restores the screen with a message', async () => {
  const h = harness({}, { signOut: async () => { throw new Error('x'); } });
  await h.actions.cancel();
  assert.equal(h.state.leaving, false);
  assert.equal(h.state.formMessage, 'That did not work. Please try again.');
});

test('cancel and submit refuse while busy', async () => {
  const h = harness({ busy: true });
  await h.actions.cancel(); await h.actions.submit();
  assert.deepEqual(h.calls, []);
});
