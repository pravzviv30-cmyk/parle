/**
 * Tutor memory in the new look (stage 6 S7b): the old screen's content
 * (`profile/TutorMemoryScreen.tsx`) in Citron and Corail. The correction style
 * is not edited here (contract point 2): a row with the current level opens
 * Corrections. Words come from `profile/tutorMemory.ts` and
 * `tutor/strictness.ts`. Imports no React and no React Native.
 */
import { ADD_GOAL, FORGET_ALL, FORGET_ONE, GOALS_LABEL, GOALS_SUB, MEMORY_PAUSE_SUB, MEMORY_PAUSE_TITLE, MEMORY_SCOPE, REMOVE_GOAL, WHAT_LEAVES } from '../../profile/tutorMemory.ts';
import { STRICTNESS_ROW } from '../../tutor/strictness.ts';
import type { CloudGround, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export const CLEAR_TITLE = 'Clear remembered details?';
export const CLEAR_BODY = 'Your tutor will stop using the details listed here and its remembered greeting. Your goals, learning progress and saved conversations will stay.';
export const CLEAR_CANCEL = 'Keep details';
export const EDIT_HINT = 'Edit or forget a remembered detail below. Changes apply to your next conversation.';
export const FOOTNOTE = 'Changes apply to your next conversation. Clearing details keeps your goals, correction preferences and saved conversations.';
export const EMPTY_ACTION = 'Choose a scene';

export type TutorMemoryLookInput = {
  title: string;
  summary: string;
  paused: boolean;
  facts: readonly { en: string; kind: string; origin: string }[];
  goals: readonly string[];
  /** Room for another goal (fewer than MAX_LEARNER_GOALS). */
  room: boolean;
  empty: string;
  status: string | null;
  saving: boolean;
  /** The current correction level's label. */
  correction: string;
};

export type TutorMemoryState = {
  title: string; summary: string;
  pause: { title: string; detail: string; on: boolean; disabled: boolean };
  hint: string; details: readonly string[];
  status: string | null;
  facts: TutorMemoryLookInput['facts']; forgetOne: string;
  emptyLine: string | null; emptyAction: string;
  showClear: boolean; clearLabel: string;
  goals: { label: string; sub: string; items: readonly string[]; remove: string; room: boolean; add: string };
  correction: { title: string; value: string; open: 'Corrections' };
  clear: { title: string; body: string; cancel: string; confirm: string; irreversible: true };
  footnote: string;
  cloud: { mood: CloudMood; pose: CloudPose; ground: CloudGround };
  /** No filled button on the page; the edit sheet carries its own Save. */
  primary: null;
};

export function tutorMemoryState(input: TutorMemoryLookInput): TutorMemoryState {
  return {
    title: input.title, summary: input.summary,
    pause: { title: MEMORY_PAUSE_TITLE, detail: MEMORY_PAUSE_SUB, on: input.paused, disabled: input.saving },
    hint: EDIT_HINT, details: [WHAT_LEAVES, MEMORY_SCOPE],
    status: input.status,
    facts: input.facts, forgetOne: FORGET_ONE,
    emptyLine: input.facts.length === 0 ? input.empty : null, emptyAction: EMPTY_ACTION,
    showClear: input.facts.length > 0, clearLabel: FORGET_ALL,
    goals: { label: GOALS_LABEL, sub: GOALS_SUB, items: input.goals, remove: REMOVE_GOAL, room: input.room, add: ADD_GOAL },
    correction: { title: STRICTNESS_ROW, value: input.correction, open: 'Corrections' },
    clear: { title: CLEAR_TITLE, body: CLEAR_BODY, cancel: CLEAR_CANCEL, confirm: FORGET_ALL, irreversible: true },
    footnote: FOOTNOTE,
    cloud: { mood: 'listen', pose: 'sit', ground: 'ground' },
    primary: null,
  };
}
