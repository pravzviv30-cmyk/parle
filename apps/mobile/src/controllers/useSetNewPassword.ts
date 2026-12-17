/** Set-new-password state and requests for any view; the view keeps the visuals. */

import { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { useAuth } from '../auth/useAuth.tsx';
import { setNewPasswordActions } from './setNewPasswordActions.ts';

export function useSetNewPassword({ onDone }: { onDone: () => void }) {
  const { adapter } = useAuth();
  const running = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const [leaving, setLeaving] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  // Two field errors and one banner. The length and the mismatch each belong to
  // a field, and Field is what announces them; a failure from the provider
  // belongs to neither, so it keeps a line of its own.
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const actions = setNewPasswordActions({ adapter, keyboard: Keyboard, password, confirm, busy, leaving, alive, running, onDone, setPasswordError, setConfirmError, setFormMessage, setBusy, setLeaving });
  return { password, setPassword, confirm, setConfirm, passwordError, confirmError, formMessage, busy, leaving, alive, ...actions };
}
