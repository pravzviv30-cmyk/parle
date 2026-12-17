/** Sign-in state and requests for any sign-in view; the view keeps the visuals. */

import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { useAuth } from '../auth/useAuth.tsx';
import { appleSignInOffered } from '../auth/apple.ts';
import type { AuthAction } from '../auth/busyLabel.ts';
import { signInActions, type SignInMode } from './signInActions.ts';

export function useSignIn({ initialEmail, focusPassword }: { initialEmail: string; focusPassword: () => void }) {
  const { adapter } = useAuth();
  const [mode, setMode] = useState<SignInMode>('signin');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [providerMessage, setProviderMessage] = useState<string | null>(null);
  const [formOk, setFormOk] = useState(false);
  // One flag for the screen, and it names the request that is running. Every
  // other button disables while anything is in flight; the active button
  // keeps its colour and shows the request label and spinner.
  const [pending, setPending] = useState<AuthAction | null>(null);
  const busy = pending !== null;
  const alive = useRef(true);
  const requestRunning = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  // Asked once, and false until it answers. A door is drawn only where the
  // platform can open it; Android and web use configured browser OAuth, and
  // an iPhone too old for it says no as well. Drawing the button first and
  // hiding it after would flash a door that was never there.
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
  const actions = signInActions({ adapter, keyboard: Keyboard, email, password, busy, alive, requestRunning, focusPassword, setMode, setEmailError, setFormMessage, setProviderMessage, setFormOk, setPending });
  return { mode, email, setEmail, password, setPassword, emailError, setEmailError, formMessage, providerMessage, formOk, pending, busy, alive, requestRunning, appleOffered, ...actions };
}
