/**
 * The age gate's logic, shared by the view that draws it (onboarding/AgeGateScreen.tsx
 * today, a look/ view later). The confirmation is the only way past, and it passes once.
 */
import { useEffect, useRef, useState } from 'react';
import { ageGate } from '../onboarding/answers.ts';

/** What the screen shows for an answer: the refusal once earned, and the answers until then. */
export function ageGateView(oldEnough: boolean | null) {
  return { refusal: oldEnough === false ? ageGate(false).refusal : null, showAnswers: oldEnough !== false };
}

export function ageGateActions({ passed, setOldEnough, onPass }: {
  passed: { current: boolean };
  setOldEnough: (value: boolean) => void;
  onPass: () => void;
}) {
  return {
    deny: () => setOldEnough(false),
    confirm: () => {
      if (passed.current) return;
      passed.current = true;
      setOldEnough(true);
      onPass();
    },
  };
}

export function useAgeGate(onPass: () => void) {
  // What they said on this pass. Null until they answer either way, so the
  // refusal only appears once it has been earned.
  const [oldEnough, setOldEnough] = useState<boolean | null>(null);
  const passed = useRef(false);
  useEffect(() => {
    passed.current = false;
  }, []);
  return { oldEnough, ...ageGateView(oldEnough), ...ageGateActions({ passed, setOldEnough, onPass }) };
}
