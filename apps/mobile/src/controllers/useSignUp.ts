/** Sign-up state and requests for any sign-up view; the view keeps the visuals. */

import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { useAuth } from '../auth/useAuth.tsx';
import { appleSignInOffered } from '../auth/apple.ts';
import type { AuthAction } from '../auth/busyLabel.ts';
import type { SignUpFormDraft } from '../auth/signUpFormDraft.ts';
import { signupProblems } from '../auth/signupForm.ts';
import { signUpActions } from './signUpActions.ts';

type Focusable = { current: { focus: () => void } | null };

export function useSignUp({ initialEmail, formDraft, onFormDraftChange, onTermsAccepted, emailRef, passwordRef, confirmRef }: { initialEmail: string; formDraft?: SignUpFormDraft; onFormDraftChange?: (draft: SignUpFormDraft) => void; onTermsAccepted?: (email: string) => boolean | void; emailRef: Focusable; passwordRef: Focusable; confirmRef: Focusable }) {
  const { adapter } = useAuth();
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(formDraft?.password ?? '');
  const [confirm, setConfirm] = useState(formDraft?.confirm ?? '');
  // Autofill may update several fields in one batch. Publish the committed
  // values together rather than overwriting a sibling with a stale snapshot.
  useEffect(() => { onFormDraftChange?.({ email, password, confirm }); }, [email, password, confirm, onFormDraftChange]);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [providerMessage, setProviderMessage] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);
  // One flag, naming the request that is running: everything greys, and only
  // the button that started it changes its words.
  const [pending, setPending] = useState<AuthAction | null>(null);
  const [resending, setResending] = useState(false);
  const busy = pending !== null || resending;
  const alive = useRef(true);
  const requestRunning = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  const clearResult = () => { setFormMessage(null); setProviderMessage(null); setFormOk(false); };
  const validateForm = () => {
    const problems = signupProblems(email, password, confirm);
    setEmailError(problems.email);
    setPasswordError(problems.password);
    setConfirmError(problems.confirm);
    if (problems.email) emailRef.current?.focus();
    else if (problems.password) passwordRef.current?.focus();
    else if (problems.confirm) confirmRef.current?.focus();
    return problems.email === null && problems.password === null && problems.confirm === null;
  };
  // Asked once, and false until it answers. The Apple door is drawn only where
  // the platform can open it; the adapter checks provider configuration.
  const [appleOffered, setAppleOffered] = useState(false);
  useEffect(() => {
    let alive = true;
    void appleSignInOffered().then((offered) => {
      if (alive) setAppleOffered(offered);
    });
    return () => {
      alive = false;
    };
  }, []);
  const actions = signUpActions({ adapter, keyboard: Keyboard, email, password, busy, formOk, alive, requestRunning, validateForm, onTermsAccepted, setFormMessage, setProviderMessage, setFormOk, setPending, setResending });
  return { email, setEmail, password, setPassword, confirm, setConfirm, emailError, setEmailError, passwordError, setPasswordError, confirmError, setConfirmError, formMessage, providerMessage, formOk, pending, resending, busy, alive, requestRunning, appleOffered, canResend: Boolean(adapter.resendConfirmation), clearResult, validateForm, ...actions };
}
