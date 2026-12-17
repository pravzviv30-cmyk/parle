/**
 * Sign-in request handlers, moved verbatim from SignInScreen so a view outside
 * auth/ can render them. Pure: state, setters, refs, adapter and keyboard are
 * injected, so node tests drive it without a renderer.
 */

import type { AuthAdapter } from '../auth/types.ts';
import type { AuthAction } from '../auth/busyLabel.ts';
import { looksLikeEmail } from '../auth/validate.ts';
import { friendly } from '../auth/friendly.ts';

export type SignInMode = 'signin' | 'reset' | 'reset-sent';
type Ref<T> = { current: T };
type Set<T> = (value: T) => void;

export type SignInDeps = {
  adapter: Pick<AuthAdapter, 'signInWithPassword' | 'signInWithGoogle' | 'signInWithApple' | 'sendPasswordReset'>;
  keyboard: { dismiss: () => void };
  email: string;
  password: string;
  busy: boolean;
  alive: Ref<boolean>;
  requestRunning: Ref<boolean>;
  focusPassword: () => void;
  setMode: Set<SignInMode>;
  setEmailError: Set<string | null>;
  setFormMessage: Set<string | null>;
  setProviderMessage: Set<string | null>;
  setFormOk: Set<boolean>;
  setPending: Set<AuthAction | null>;
};

export function signInActions({ adapter, keyboard: Keyboard, email, password, busy, alive, requestRunning, focusPassword, setMode, setEmailError, setFormMessage, setProviderMessage, setFormOk, setPending }: SignInDeps) {
  const submit = async () => {
    // The keyboard's return key is not a button and cannot be greyed out, so
    // the guard is here rather than only on the pill.
    if (busy) return;
    if (requestRunning.current) return;
    const emailProblem = looksLikeEmail(email) ? null : 'That does not look like an email address.';
    setEmailError(emailProblem);
    setFormMessage(null);
    setProviderMessage(null);
    if (emailProblem) return;
    if (!password) { setFormMessage('Enter your password to sign in.'); focusPassword(); return; }
    Keyboard.dismiss();
    requestRunning.current = true;
    setPending('signIn');
    try {
      const result = await adapter.signInWithPassword(email.trim(), password);
      if (alive.current && !result.ok) { setFormOk(false); setFormMessage(result.message); }
    } catch (error) {
      if (alive.current) { setFormOk(false); setFormMessage(friendly(error as { message?: string })); }
    } finally {
      requestRunning.current = false;
      if (alive.current) setPending(null);
    }
  };

  const google = async () => {
    if (busy) return;
    if (requestRunning.current) return;
    requestRunning.current = true;
    setPending('google');
    setFormMessage(null);
    setProviderMessage(null);
    try {
      Keyboard.dismiss();
      const result = await adapter.signInWithGoogle();
      if (alive.current && !result.ok) setProviderMessage(result.message);
    } catch (error) {
      if (alive.current) setProviderMessage(friendly(error as { message?: string }));
    } finally {
      requestRunning.current = false;
      if (alive.current) setPending(null);
    }
  };

  const apple = async () => {
    if (busy) return;
    if (requestRunning.current) return;
    requestRunning.current = true;
    setPending('apple');
    setFormMessage(null);
    setProviderMessage(null);
    try {
      Keyboard.dismiss();
      const result = await adapter.signInWithApple();
      if (alive.current && !result.ok) setProviderMessage(result.message);
    } catch (error) {
      if (alive.current) setProviderMessage(friendly(error as { message?: string }));
    } finally {
      requestRunning.current = false;
      if (alive.current) setPending(null);
    }
  };

  const forgot = async () => {
    if (busy) return;
    if (requestRunning.current) return;
    setProviderMessage(null);
    const emailProblem = looksLikeEmail(email) ? null : 'Type your email above first, then tap this again.';
    setEmailError(null);
    if (emailProblem) {
      setFormOk(false);
      setFormMessage(emailProblem);
      return;
    }
    Keyboard.dismiss();
    requestRunning.current = true;
    setPending('sendReset');
    try {
      const result = await adapter.sendPasswordReset(email.trim());
      if (!alive.current) return;
      setFormOk(result.ok);
      if (result.ok) setMode('reset-sent');
      setFormMessage(result.ok ? result.message ?? 'Check your email for a reset link.' : result.message);
    } catch (error) {
      if (alive.current) { setFormOk(false); setFormMessage(friendly(error as { message?: string })); }
    } finally {
      requestRunning.current = false;
      if (alive.current) setPending(null);
    }
  };

  const returnToSignIn = () => { if (busy || requestRunning.current) return; setMode('signin'); setFormMessage(null); setFormOk(false); };
  const startReset = () => { if (!busy) { setMode('reset'); setFormMessage(null); } };

  return { submit, google, apple, forgot, returnToSignIn, startReset };
}
