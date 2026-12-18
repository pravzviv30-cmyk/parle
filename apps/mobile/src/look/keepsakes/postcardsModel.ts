/**
 * Postcards in the new look (stage 6 S6, batch 6b): which state, Cloud per
 * state, which one action is filled, and which card is the newest. Words are
 * the old screen's, the title is the decided rename. Pure: no React.
 */
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export const POSTCARDS_COPY = {
  title: 'Postcards',
  empty: 'A place postcard comes with a scene you finish on your own. Practice with help is welcome, too.',
  choose: 'Choose a scene',
  /** The old screen's first sentence; its "open this page again" gives way to the retry. */
  unread: 'Your postcards could not be read.',
  retry: 'Read it again',
  earnedBy: 'Earned by finishing this scene independently.',
  details: 'See scene details',
} as const;

export type PostcardsState = 'loading' | 'failed' | 'none' | 'earned';
export interface PostcardsScreen<C> {
  state: PostcardsState;
  cloud: { mood: CloudMood; pose: CloudPose } | null;
  /** The one filled button (P4): choose a scene when there is none, read again when the read failed. */
  primary: 'choose' | 'retry' | null;
  newest: C | null;
  older: C[];
}

export function postcardsScreen<C extends { at: number | null }>(input: { read: 'loading' | 'failed' | 'ready'; cards: readonly C[] }): PostcardsScreen<C> {
  const none = { newest: null, older: [] };
  if (input.read === 'loading') return { state: 'loading', cloud: null, primary: null, ...none };
  if (input.read === 'failed') return { state: 'failed', cloud: { mood: 'oops', pose: 'sit' }, primary: 'retry', ...none };
  if (input.cards.length === 0) return { state: 'none', cloud: { mood: 'show', pose: 'sit' }, primary: 'choose', ...none };
  const [newest, ...older] = [...input.cards].sort((a, b) => (b.at ?? -1) - (a.at ?? -1));
  return { state: 'earned', cloud: { mood: 'proud', pose: 'perch' }, primary: null, newest: newest!, older };
}
