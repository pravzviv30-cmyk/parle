/**
 * Then and now in the new look (stage 6 S6, batch 6b): the state and the one
 * filled button. Rows, words and the lock are `journey/thenNowView.ts`'s. The
 * learner's own voice is never stored, so the page is words only. Pure.
 */
export const THEN_NOW_LOOK_COPY = {
  /** The old line without "come back to this page", since a retry is here now. */
  unread: 'Your scenes could not be read just now.',
  retry: 'Try again',
} as const;

export interface ThenNowScreen {
  state: 'loading' | 'failed' | 'locked' | 'rows';
  primary: 'retry' | null;
}

export function thenNowScreen(input: { read: 'loading' | 'failed' | 'ready'; locked: boolean }): ThenNowScreen {
  if (input.read === 'loading') return { state: 'loading', primary: null };
  if (input.read === 'failed') return { state: 'failed', primary: 'retry' };
  return { state: input.locked ? 'locked' : 'rows', primary: null };
}
