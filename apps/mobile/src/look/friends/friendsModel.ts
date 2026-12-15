/**
 * Friends in the new look (stage 6 S3; board You.dc.html "Friends · before you
 * join" and "Friends · your circle"). A redraw of today's page, nothing more:
 * the words are FriendsTab.tsx's and friends/friendsView.ts's, the actions the
 * same, no points, ranks or per-person counts (social-systems review). Pure: no
 * React, no React Native.
 */
import { friendsEntry, FRIENDS_FRENCH_IDEA, FRIENDS_PRIVACY_LINK, FRIENDS_START, FRIENDS_START_BODY, FRIENDS_START_TITLE } from '../../friends/friendsView.ts';
import { friendsByName, REACTIONS, type SocialSnapshot } from '../../friends/socialModel.ts';
import type { CloudGround, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export type FriendsInput = { snapshot: SocialSnapshot | null; error: string; busy: boolean; shareNote: string };
export type FriendsPrimary = { key: 'retry' | 'setup' | 'scene'; label: string; in: 'footer' | 'lead' } | null;
export type FriendsCloud = { mood: CloudMood; pose: CloudPose; ground: CloudGround };

export type ChallengeCard =
  | { kind: 'pending'; id: string; title: string; line: string; join: string | null; dismiss: { label: 'Decline' | 'Cancel invitation'; action: 'declineChallenge' | 'leaveChallenge' } }
  | { kind: 'active'; id: string; title: string; total: string; done: number; target: number; explain: string; lead: boolean; scene: string; leave: string }
  | { kind: 'finished'; id: string; partner: string; title: string; french: string; line: string; share: string };

export type FriendRow = { id: string; name: string; username: string; initial: string; canInvite: boolean };
export type NoticeCard = { id: string; body: string; week: string; reactions: { label: string; on: boolean; lang: 'fr' | undefined }[] };

type Common = { primary: FriendsPrimary; errorNote: string | null; busyNote: string | null; shareNote: string | null; cloud: FriendsCloud | null };
export type FriendsState =
  | (Common & { screen: 'loading'; loading: string })
  | (Common & { screen: 'error' })
  | (Common & { screen: 'start'; title: string; body: string; privateNote: string; privacyLink: string })
  | (Common & {
    screen: 'circle'; title: string;
    doors: { key: 'add' | 'privacy'; title: string }[];
    friendsHeading: string; friends: FriendRow[]; emptyCircle: string; inviteFriend: string;
    togetherHeading: string; idea: string; challenges: ChallengeCard[];
    options: { title: string; actions: readonly string[]; note: string; reasonLabel: string; reasonPlaceholder: string };
    noticesHeading: string; markRead: string | null; noticesEmpty: string | null; notices: NoticeCard[];
  });

export const REASON_MAX = 500;
/** The Field part has no maxLength, so the draft is clamped as it is typed. */
export const reasonDraft = (text: string): string => text.slice(0, REASON_MAX);
export const canReport = (reason: string, busy: boolean): boolean => reason.trim() !== '' && !busy;

const EXPLAIN = 'Four conversations between two friends, counting up to one per person each day after you both join. Any unfinished challenge simply ends with the week.';
const FRENCH_REACTIONS = new Set(['Bravo!', 'Bien joué!']);
const initialOf = (name: string, username: string): string => (Array.from(name.trim())[0] ?? Array.from(username)[0] ?? '?').toUpperCase();

export function friendsState({ snapshot: s, error, busy, shareNote }: FriendsInput): FriendsState {
  const common = { errorNote: error || null, busyNote: busy ? 'Updating your circle…' : null, shareNote: shareNote || null };
  const retry: FriendsPrimary = error ? { key: 'retry', label: 'Try again', in: 'footer' } : null;
  const entry = friendsEntry(s);
  if (!s || entry === 'loading') {
    return error ? { ...common, screen: 'error', primary: retry, cloud: null } : { ...common, screen: 'loading', loading: 'Opening your circle…', primary: null, cloud: null };
  }
  if (entry === 'start') {
    return { ...common, screen: 'start', primary: retry ?? { key: 'setup', label: FRIENDS_START, in: 'footer' }, cloud: { mood: 'cheer', pose: 'stand', ground: 'ground' },
      title: FRIENDS_START_TITLE, body: FRIENDS_START_BODY, privateNote: 'Your recordings and text stay private.', privacyLink: FRIENDS_PRIVACY_LINK };
  }
  let leadTaken = retry !== null;
  const challenges: ChallengeCard[] = s.challenges.map((c) => {
    const title = `You and ${c.partner}`;
    if (c.status === 'pending') {
      return { kind: 'pending', id: c.id, title, line: c.incoming ? 'An invitation to learn together.' : 'Invitation sent. Your partner chooses whether to join.',
        join: c.incoming ? 'Join challenge' : null, dismiss: c.incoming ? { label: 'Decline', action: 'declineChallenge' } : { label: 'Cancel invitation', action: 'leaveChallenge' } };
    }
    if (c.count >= c.target) {
      return { kind: 'finished', id: c.id, partner: c.partner, title, french: 'Un peu de français, ensemble.',
        line: 'Your shared postcard. Four conversations together, now part of your story.', share: 'Share our postcard' };
    }
    const lead = !leadTaken;
    leadTaken = true;
    return { kind: 'active', id: c.id, title, total: `${c.count} of ${c.target} conversations`, done: c.count, target: c.target, explain: EXPLAIN, lead,
      scene: 'Choose a French scene', leave: 'Leave challenge' };
  });
  const hasLead = challenges.some((c) => c.kind === 'active' && c.lead);
  const visible = s.notices.filter(n => n.kind !== 'result');
  return {
    ...common, screen: 'circle', title: 'Friends',
    primary: retry ?? (hasLead ? { key: 'scene', label: 'Choose a French scene', in: 'lead' } : null),
    cloud: { mood: 'wink', pose: 'perch', ground: 'ground' },
    doors: [
      { key: 'add', title: s.requests.some(r => r.direction === 'incoming') ? 'Add friends, requests waiting' : 'Add friends' },
      { key: 'privacy', title: 'Privacy & notifications' },
    ],
    friendsHeading: 'Learning alongside you',
    friends: friendsByName(s.friends).map((f) => ({ id: f.id, name: f.name, username: `@${f.username}`, initial: initialOf(f.name, f.username),
      canInvite: !s.challenges.some(c => c.partnerId === f.id) })),
    emptyCircle: 'Invite someone you know to practise French together.', inviteFriend: 'Invite a friend',
    togetherHeading: 'Together this week', idea: FRIENDS_FRENCH_IDEA, challenges,
    options: { title: 'Friend options', actions: ['Invite to a shared challenge', 'Remove friend', 'Block this person', 'Report and block'],
      note: 'Removing or blocking also ends shared challenges. They will not be notified.',
      reasonLabel: 'Reason for reporting (private)', reasonPlaceholder: 'e.g. Unwanted messages' },
    noticesHeading: 'Small moments worth noticing',
    markRead: s.notices.some(n => !n.read) ? 'Mark updates as read' : null,
    noticesEmpty: s.notices.length ? null : 'Shared milestones and encouragement will appear here. Everyone controls what they share.',
    notices: visible.map((n) => ({ id: n.id, body: n.body, week: `Week of ${n.week}`,
      reactions: n.actorId !== s.self.id && n.kind !== 'reaction'
        ? REACTIONS.map((r) => ({ label: r, on: n.reactions.includes(r), lang: FRENCH_REACTIONS.has(r) ? 'fr' as const : undefined }))
        : [] })),
  };
}
