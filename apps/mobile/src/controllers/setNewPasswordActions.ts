/**
 * Set-new-password request handlers, moved verbatim from SetNewPasswordScreen
 * so a view outside auth/ can render them. Pure and injected for node tests.
 */

import type { AuthAdapter } from '../auth/types.ts';
import { PASSWORD_MIN, passwordTooShort } from '../auth/validate.ts';

type Ref<T> = { current: T };
type Set<T> = (value: T) => void;

export type SetNewPasswordDeps = {
  adapter: Pick<AuthAdapter, 'signOut' | 'completePasswordReset'>;
  keyboard: { dismiss: () => void };
  password: string;
  confirm: string;
  busy: boolean;
  leaving: boolean;
  alive: Ref<boolean>;
  running: Ref<boolean>;
  onDone: () => void;
  setPasswordError: Set<string | null>;
  setConfirmError: Set<string | null>;
  setFormMessage: Set<string | null>;
  setBusy: Set<boolean>;
  setLeaving: Set<boolean>;
};

export function setNewPasswordActions({ adapter, keyboard: Keyboard, password, confirm, busy, leaving, alive, running, onDone, setPasswordError, setConfirmError, setFormMessage, setBusy, setLeaving }: SetNewPasswordDeps) {
  // A way out that grants nothing. The recovery link signed this device in
  // only to choose a password, so leaving without one signs it out again: the
  // learner lands on sign in, and no reset link becomes a way into the app.
  const cancel = async () => {
    if (busy || leaving || running.current) return;
    running.current = true;
    setLeaving(true);
    try {
      await adapter.signOut();
    } catch {
      if (alive.current) { setLeaving(false); setFormMessage('That did not work. Please try again.'); }
    } finally {
      running.current = false;
    }
  };

  const submit = async () => {
    // The keyboard's return key cannot be greyed out, so the guard is here too.
    if (busy || leaving || running.current) return;
    const passwordProblem = passwordTooShort(password) ? `Passwords need at least ${PASSWORD_MIN} characters.` : null;
    const confirmProblem = confirm !== password ? 'The two passwords are not the same yet.' : null;
    setPasswordError(passwordProblem);
    setConfirmError(confirmProblem);
    setFormMessage(null);
    if (passwordProblem || confirmProblem) return;
    running.current = true;
    Keyboard.dismiss();
    setBusy(true);
    try {
    const result = (await adapter.completePasswordReset?.(password)) ?? {
      ok: false as const,
      message: 'Password reset is not available here.',
    };
    if (!alive.current) return;
    if (result.ok) {
      onDone();
    } else {
      setFormMessage(result.message);
    }
    } catch { if (alive.current) setFormMessage('Your password could not be saved. Please try again.'); }
    finally { running.current = false; if (alive.current) setBusy(false); }
  };

  return { cancel, submit };
}
