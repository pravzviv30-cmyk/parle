/**
 * What the new-look Tutor memory page reads and writes (stage 6 S7b): the
 * same calls `profile/TutorMemoryScreen.tsx` makes, kept outside `look/`
 * because they reach the profile store (look/importBan.test.ts). Every write
 * goes through `profile/memory.ts` and the profile context's `updateMemory`.
 * The correction style is only read here; Corrections edits it.
 */
import { useEffect, useRef, useState } from 'react';
import { memoryPaused } from '@luvani/brain/profile';
import { useProfile } from '../app/ProfileContext.tsx';
import { tutorNameOf } from '../tutor/tutorName.ts';
import { STRICTNESS_OPTIONS, strictnessOf } from '../tutor/strictness.ts';
import {
  MAX_LEARNER_GOALS, factOriginLabel, visibleFacts, withFactEdited, withFactForgotten, withGoalEdited,
  withLearnerGoal, withMemoryCleared, withMemoryPaused, withoutLearnerGoal,
} from '../profile/memory.ts';
import { KIND_GLOSS, memoryEmptyLine, memoryLabel, memoryStatusLine, memorySummary } from '../profile/tutorMemory.ts';
import type { TutorMemoryLookInput } from '../look/settings/tutorMemoryLookModel.ts';

export type MemoryEdit = { kind: 'fact' | 'goal'; original: string; text: string };

export function useTutorMemoryLookData() {
  const { profile, updateMemory } = useProfile();
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [forgotten, setForgotten] = useState(false);

  // As TutorMemoryScreen's commitMemory, unchanged.
  const commit = async (edit: Parameters<typeof updateMemory>[0]): Promise<boolean> => {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setMemoryError(null);
    setForgotten(false);
    const ok = await updateMemory(edit).catch(() => false);
    savingRef.current = false;
    if (!alive.current) return false;
    setSaving(false);
    if (!ok) setMemoryError('Your memory change could not be saved. It has not been applied. Try again.');
    return ok;
  };
  const forgetNote = (ok: boolean) => { if (ok && alive.current) setForgotten(true); };

  const name = tutorNameOf(profile);
  const strictness = strictnessOf(profile);
  const input: TutorMemoryLookInput = {
    title: memoryLabel(name),
    summary: memorySummary(profile, name),
    paused: memoryPaused(profile.brain),
    facts: visibleFacts(profile).map((fact) => ({ en: fact.en, kind: KIND_GLOSS[fact.kind], origin: factOriginLabel(fact) })),
    goals: profile.learnerGoals,
    room: profile.learnerGoals.length < MAX_LEARNER_GOALS,
    empty: memoryEmptyLine(profile),
    status: memoryStatusLine({ saving, error: memoryError, forgotten }),
    saving,
    correction: STRICTNESS_OPTIONS.find((option) => option.value === strictness)?.label ?? '',
  };
  return {
    input,
    alive,
    pause: (paused: boolean) => { void commit((current) => withMemoryPaused(current, paused)); },
    forget: (en: string) => { void commit((current) => withFactForgotten(current, en)).then(forgetNote); },
    clear: () => commit(withMemoryCleared).then((ok) => { forgetNote(ok); return ok; }),
    addGoal: (text: string) => commit((current) => withLearnerGoal(current, text)),
    removeGoal: (goal: string) => { void commit((current) => withoutLearnerGoal(current, goal)); },
    saveEdit: (edit: MemoryEdit) => commit((current) => edit.kind === 'fact'
      ? withFactEdited(current, edit.original, edit.text) : withGoalEdited(current, edit.original, edit.text)),
  };
}
