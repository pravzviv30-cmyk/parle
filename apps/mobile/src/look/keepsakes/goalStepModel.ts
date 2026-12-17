/**
 * Goal step in the new look (stage 6 S6, batch 6b): the state, Cloud, the one
 * filled button and how much of the suggestion card shows. When the activity
 * could not be read the card is shortened (no example, no fine print) so the
 * failed part is in view, and the retry takes the filled place (P1). Words are
 * `goals/copy.ts`'s. Pure: no React.
 */
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export interface GoalStepScreen {
  state: 'gone' | 'loading' | 'unread' | 'ready';
  cloud: { mood: CloudMood; pose: CloudPose } | null;
  primary: 'openMemory' | 'start' | 'retry' | null;
  card: 'none' | 'full' | 'short';
  trail: 'none' | 'blocks' | 'unread' | 'empty' | 'rows';
}

export function goalStepScreen(input: { goal: boolean; suggestion: boolean; read: 'loading' | 'unread' | 'loaded'; trail: number }): GoalStepScreen {
  if (!input.goal) return { state: 'gone', cloud: null, primary: 'openMemory', card: 'none', trail: 'none' };
  const card = input.suggestion ? 'full' : 'none';
  const start = input.suggestion ? 'start' : null;
  if (input.read === 'loading') return { state: 'loading', cloud: null, primary: start, card, trail: 'blocks' };
  if (input.read === 'unread') return { state: 'unread', cloud: { mood: 'oops', pose: 'sit' }, primary: 'retry', card: input.suggestion ? 'short' : 'none', trail: 'unread' };
  return { state: 'ready', cloud: input.suggestion ? { mood: 'encourage', pose: 'perch' } : null, primary: start, card, trail: input.trail > 0 ? 'rows' : 'empty' };
}

/** The old screen's inline words, moved here unchanged so a sweep can read them. */
export const GOAL_LOOK_COPY = {
  fine: 'This is a scene from the current beginner catalogue. Your AI tutor can use your goal for context; it is not a tailored course or a promise of real-world ability.',
  memory: 'You can change or remove this goal in tutor memory. The French you have saved and practised stays with you.',
  edit: 'Edit this goal',
} as const;
