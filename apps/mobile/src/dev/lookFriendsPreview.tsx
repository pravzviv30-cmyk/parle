/** Friends in the new look, on fixtures (stage 6 S3): no network, no navigation. Names are sample data. */
import type { ReactElement } from 'react';
import { FriendsBody, type FriendsActions, type FriendsSheet } from '../look/friends/FriendsView.tsx';
import { friendsState, type FriendsInput } from '../look/friends/friendsModel.ts';
import { DEFAULT_SOCIAL_SETTINGS, type SocialChallenge, type SocialSnapshot } from '../friends/socialModel.ts';

const nop = () => {};
const none: FriendsActions = { back: nop, retry: nop, addFriends: nop, privacy: nop, scene: nop, join: nop, dismiss: nop, leave: nop, share: nop,
  markRead: nop, react: nop, openOptions: nop, closeOptions: nop, setReason: nop, invite: nop, remove: nop, block: nop, report: nop };
const lea = { id: 'f1', name: 'Léa', username: 'lea.b', points: null, days: 0, conversations: 0 };
const challenge = (over: Partial<SocialChallenge>): SocialChallenge => ({ id: 'c1', partner: 'Léa', partnerId: 'f1', status: 'active', incoming: false, count: 2, target: 4, expires: '2026-12-21', ...over });
const circle = (over: Partial<SocialSnapshot> = {}): SocialSnapshot => ({
  self: { id: 'me', name: 'Maya', username: 'maya', points: null, days: 0, conversations: 0 }, friends: [lea], requests: [], challenges: [challenge({})],
  notices: [], blocked: [], settings: { ...DEFAULT_SOCIAL_SETTINGS, enabled: true }, week: '2026-12-14', resets: '2026-12-21', ...over,
});
const base: FriendsInput = { snapshot: circle(), error: '', busy: false, shareNote: '' };
const draw = (over: Partial<FriendsInput>, sheet: FriendsSheet = null) => () =>
  <FriendsBody state={friendsState({ ...base, ...over })} sheet={sheet} busy={over.busy ?? false} actions={none} />;

export const FRIENDS_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-friends-start': { label: 'Friends: before you join', render: draw({ snapshot: circle({ settings: DEFAULT_SOCIAL_SETTINGS, friends: [], challenges: [] }) }) },
  'look-friends-circle': { label: 'Friends: your circle', render: draw({}) },
  'look-friends-error': { label: 'Friends: could not connect (undrawn)', render: draw({ snapshot: null, error: 'Friends could not connect. Please try again.' }) },
  'look-friends-loading': { label: 'Friends: loading (undrawn)', render: draw({ snapshot: null }) },
  'look-friends-updating': { label: 'Friends: updating (undrawn)', render: draw({ busy: true }) },
  'look-friends-empty': { label: 'Friends: empty circle (undrawn)', render: draw({ snapshot: circle({ friends: [], challenges: [] }) }) },
  'look-friends-pending': { label: 'Friends: pending challenges (undrawn)', render: draw({ snapshot: circle({
    requests: [{ id: 'r1', username: 'sam', name: 'Sam', direction: 'incoming' }],
    challenges: [challenge({ status: 'pending', incoming: true }), challenge({ id: 'c2', partner: 'Sam', partnerId: 'f2', status: 'pending' })] }) }) },
  'look-friends-finished': { label: 'Friends: finished challenge, postcard (undrawn)', render: draw({ snapshot: circle({ challenges: [challenge({ count: 4 })] }) }) },
  'look-friends-options': { label: 'Friends: friend options sheet (undrawn)', render: draw({ snapshot: circle({ challenges: [] }) }, { friendId: 'f1', reason: '' }) },
  'look-friends-notices': { label: 'Friends: small moments (undrawn)', render: draw({ snapshot: circle({ notices: [
    { id: 'n1', actor: 'Léa', actorId: 'f1', kind: 'milestone', body: 'Léa finished a first café scene.', read: false, week: '2026-12-14', reactions: ['Bravo!'] },
  ] }) }) },
};
