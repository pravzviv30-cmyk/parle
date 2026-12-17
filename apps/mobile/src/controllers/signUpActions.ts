/**
 * Sign-up request handlers, moved verbatim from SignUpScreen so a view outside
 * auth/ can render them. Pure: state, setters, refs, adapter and keyboard are
 * injected, so node tests drive it without a renderer.
 */

import type { AuthAdapter } from '../auth/types.ts';
import type { AuthAction } from '../auth/busyLabel.ts';
import { friendly } from '../auth/friendly.ts';

type Ref<T> = { current: T };
type Set<T> = (value: T) => void;

export type SignUpDeps = {
  adapter: Pick<AuthAdapter, 'signUpWithPassword' | 'resendConfirmation' | 'signInWithGoogle' | 'signInWithApple'>;
  keyboard: { dismiss: () => void };
  email: string;
  password: string;
  busy: boolean;
  formOk: boolean;
  alive: Ref<boolean>;
  requestRunning: Ref<boolean>;
  validateForm: () => boolean;
  onTermsAccepted?: (email: string) => boolean | void;
  setFormMessage: Set<string | null>;
  setProviderMessage: Set<string | null>;
  setFormOk: Set<boolean>;
  setPending: Set<AuthAction | null>;
  setResending: Set<boolean>;
};

export function signUpActions({ adapter, keyboard: Keyboard, email, password, busy, formOk, alive, requestRunning, validateForm, onTermsAccepted, setFormMessage, setProviderMessage, setFormOk, setPending, setResending }: SignUpDeps) {
  const submit = async () => {
    if (busy || requestRunning.current) return;
    setFormMessage(null);
    setProviderMessage(null);
    if (!validateForm()) return;
    Keyboard.dismiss();
    requestRunning.current = true;
    setPending('createAccount');
    try {
      if (onTermsAccepted?.(email.trim()) === false) return;
      const result = await adapter.signUpWithPassword(email.trim(), password);
      if (!alive.current) return;
      if (result.ok) {
        // Confirmation-pending never triggers the account-created celebration.
        if (result.message) {
          setFormOk(true);
          setFormMessage(result.message);
        }
      } else {
        setFormOk(false);
        setFormMessage(result.message);
      }
    } catch (error) {
      if (alive.current) { setFormOk(false); setFormMessage(friendly(error as { message?: string })); }
    } finally {
      requestRunning.current = false;
      if (alive.current) setPending(null);
    }
  };

  const resend = async () => {
    if (busy || requestRunning.current || !formOk || !adapter.resendConfirmation) return;
    requestRunning.current = true;
    setResending(true);
    try {
      const result = await adapter.resendConfirmation(email.trim());
      if (alive.current) setFormMessage(result.message ?? 'Check your email for a confirmation link.');
    } catch (error) {
      if (alive.current) setFormMessage(friendly(error as { message?: string }));
    } finally {
      requestRunning.current = false;
      if (alive.current) setResending(false);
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
      if (onTermsAccepted?.(email.trim()) === false) return;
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
      if (onTermsAccepted?.(email.trim()) === false) return;
      const result = await adapter.signInWithApple();
      if (alive.current && !result.ok) setProviderMessage(result.message);
    } catch (error) {
      if (alive.current) setProviderMessage(friendly(error as { message?: string }));
    } finally {
      requestRunning.current = false;
      if (alive.current) setPending(null);
    }
  };

  return { submit, resend, google, apple };
}
