import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signInActions, type SignInDeps } from './signInActions.ts';

function harness(over: Partial<SignInDeps> = {}, adapterOver: Record<string, unknown> = {}) {
  const log: string[] = [];
  const state: Record<string, unknown> = {};
  const calls: string[] = [];
  const set = (name: string) => (value: unknown) => { state[name] = value; log.push(`${name}=${JSON.stringify(value)}`); };
  const adapter = {
    signInWithPassword: async (email: string, password: string) => { calls.push(`password:${email}:${password}`); return { ok: true as const }; },
    signInWithGoogle: async () => { calls.push('google'); return { ok: true as const }; },
    signInWithApple: async () => { calls.push('apple'); return { ok: true as const }; },
    sendPasswordReset: async (email: string) => { calls.push(`reset:${email}`); return { ok: true as const }; },
    ...adapterOver,
  };
  let focused = 0;
  let dismissed = 0;
  const deps: SignInDeps = {
    adapter: adapter as unknown as SignInDeps['adapter'],
    keyboard: { dismiss: () => { dismissed += 1; } },
    email: ' learner@example.com ', password: 'secret', busy: false,
    alive: { current: true }, requestRunning: { current: false },
    focusPassword: () => { focused += 1; },
    setMode: set('mode'), setEmailError: set('emailError'), setFormMessage: set('formMessage'),
    setProviderMessage: set('providerMessage'), setFormOk: set('formOk'), setPending: set('pending'),
    ...over,
  };
  return { deps, actions: signInActions(deps), state, log, calls, focused: () => focused, dismissed: () => dismissed };
}

test('sign-in submit trims the email and clears pending on success', async () => {
  const h = harness();
  await h.actions.submit();
  assert.deepEqual(h.calls, ['password:learner@example.com:secret']);
  assert.equal(h.state.pending, null);
  assert.equal(h.dismissed(), 1);
  assert.equal(h.deps.requestRunning.current, false);
});

test('sign-in failure puts the adapter message in the form', async () => {
  const h = harness({}, { signInWithPassword: async () => ({ ok: false, message: 'Wrong password.' }) });
  await h.actions.submit();
  assert.equal(h.state.formMessage, 'Wrong password.');
  assert.equal(h.state.formOk, false);
});

test('sign-in with a bad email never reaches the adapter', async () => {
  const h = harness({ email: 'nope' });
  await h.actions.submit();
  assert.equal(h.state.emailError, 'That does not look like an email address.');
  assert.deepEqual(h.calls, []);
});

test('sign-in with no password asks for it and focuses the field', async () => {
  const h = harness({ password: '' });
  await h.actions.submit();
  assert.equal(h.state.formMessage, 'Enter your password to sign in.');
  assert.equal(h.focused(), 1);
  assert.deepEqual(h.calls, []);
});

test('one request at a time: a second tap while running makes no second call', async () => {
  let release: () => void = () => {};
  const h = harness({}, { signInWithPassword: async () => { h.calls.push('password'); await new Promise<void>((r) => { release = r; }); return { ok: true }; } });
  const first = h.actions.submit();
  await h.actions.submit();
  await h.actions.google();
  release();
  await first;
  assert.deepEqual(h.calls, ['password']);
});

test('busy refuses every request', async () => {
  const h = harness({ busy: true });
  await h.actions.submit(); await h.actions.google(); await h.actions.apple(); await h.actions.forgot();
  assert.deepEqual(h.calls, []);
});

test('after unmount a failing request sets nothing', async () => {
  const h = harness({}, { signInWithPassword: async () => { h.deps.alive.current = false; return { ok: false, message: 'late' }; } });
  await h.actions.submit();
  assert.equal(h.state.formMessage, null);
  assert.equal(h.state.pending, 'signIn');
  assert.equal(h.deps.requestRunning.current, false);
});

test('google and apple failures land in providerMessage', async () => {
  const g = harness({}, { signInWithGoogle: async () => ({ ok: false, message: 'Google said no.' }) });
  await g.actions.google();
  assert.equal(g.state.providerMessage, 'Google said no.');
  const a = harness({}, { signInWithApple: async () => { throw new Error('boom'); } });
  await a.actions.apple();
  assert.equal(typeof a.state.providerMessage, 'string');
  assert.equal(a.state.pending, null);
});

test('forgot with a bad email explains and sends nothing', async () => {
  const h = harness({ email: '' });
  await h.actions.forgot();
  assert.equal(h.state.formMessage, 'Type your email above first, then tap this again.');
  assert.equal(h.state.formOk, false);
  assert.deepEqual(h.calls, []);
});

test('forgot success goes to reset-sent with the default message', async () => {
  const h = harness();
  await h.actions.forgot();
  assert.deepEqual(h.calls, ['reset:learner@example.com']);
  assert.equal(h.state.mode, 'reset-sent');
  assert.equal(h.state.formOk, true);
  assert.equal(h.state.formMessage, 'Check your email for a reset link.');
});

test('forgot success keeps the adapter message when it has one', async () => {
  const h = harness({}, { sendPasswordReset: async () => ({ ok: true, message: 'Sent.' }) });
  await h.actions.forgot();
  assert.equal(h.state.formMessage, 'Sent.');
});

test('returnToSignIn is refused while busy or running', () => {
  const busy = harness({ busy: true });
  busy.actions.returnToSignIn();
  assert.equal(busy.state.mode, undefined);
  const running = harness({ requestRunning: { current: true } });
  running.actions.returnToSignIn();
  assert.equal(running.state.mode, undefined);
  const idle = harness();
  idle.actions.returnToSignIn();
  assert.deepEqual(idle.log, ['mode="signin"', 'formMessage=null', 'formOk=false']);
});

test('startReset opens the reset state unless busy', () => {
  const idle = harness();
  idle.actions.startReset();
  assert.deepEqual(idle.log, ['mode="reset"', 'formMessage=null']);
  const busy = harness({ busy: true });
  busy.actions.startReset();
  assert.deepEqual(busy.log, []);
});
