/**
 * Your week in the new look (stage 6 S6, batch 6b): the state, Cloud per
 * state, the one filled button and the quiet ones. Never a comparison with
 * last week. Words are the old screen's. Pure: no React.
 */
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export const WEEK_COPY = {
  title: 'Your week in French',
  eyebrow: 'From your last seven days',
  nothing: 'Your week will take shape as you practise. Start with a scene that interests you.',
  nextFallback: 'Choose a scene that interests you next.',
  unread: 'Your week could not be read.',
  retry: 'Try loading your week again',
  choose: 'Choose a scene',
  next: 'Next',
  done: 'Done',
  previous: 'Previous',
} as const;

export type WeekAction = 'retry' | 'choose' | 'next' | 'done' | 'previous';
export interface WeekScreen {
  state: 'loading' | 'failed' | 'nothing' | 'first' | 'second';
  cloud: { mood: CloudMood; pose: CloudPose } | null;
  primary: WeekAction | null;
  quiet: WeekAction[];
}

export function weekScreen(input: { read: 'loading' | 'failed' | 'ready'; story: boolean; page: number }): WeekScreen {
  if (input.read === 'loading') return { state: 'loading', cloud: null, primary: null, quiet: [] };
  if (input.read === 'failed') return { state: 'failed', cloud: null, primary: 'retry', quiet: [] };
  if (!input.story) return { state: 'nothing', cloud: { mood: 'calm', pose: 'float' }, primary: 'choose', quiet: [] };
  if (input.page === 0) return { state: 'first', cloud: { mood: 'wink', pose: 'stand' }, primary: 'next', quiet: [] };
  return { state: 'second', cloud: { mood: 'wave', pose: 'walk' }, primary: 'done', quiet: ['choose', 'previous'] };
}
