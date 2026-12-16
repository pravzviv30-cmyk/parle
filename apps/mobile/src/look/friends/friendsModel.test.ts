import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SOCIAL_SETTINGS, type SocialChallenge, type SocialPerson, type SocialSnapshot } from '../../friends/socialModel.ts';
import { canReport, friendsState, reasonDraft, REASON_MAX, type FriendsInput } from './friendsModel.ts';

const person = (id: string, name: string, username: string): SocialPerson => ({ id, name, username, points: 120, days: 3, conversations: 2 });
const challenge = (over: Partial<SocialChallenge>): SocialChallenge => ({ id: 'c1', partner: 'Léa', partnerId: 'f1', status: 'active', incoming: false, count: 2, target: 4, expires: '2026-12-21', ...over });
const snap = (over: Partial<SocialSnapshot> = {}): SocialSnapshot => ({
  self: person('me', 'Maya', 'maya'), friends: [], requests: [], challenges: [], notices: [], blocked: [],
  settings: { ...DEFAULT_SOCIAL_SETTINGS, enabled: true }, week: '2026-12-14', resets: '2026-12-21', ...over,
});
const input = (over: Partial<FriendsInput> = {}): FriendsInput => ({ snapshot: snap(), error: '', busy: false, shareNote: '', ...over });

describe('Friends model', () => {
  test('loading draws blocks and no primary; a load error has Try again filled (P1)', () => {
    const loading = friendsState(input({ snapshot: null }));
    assert.equal(loading.screen, 'loading');
    assert.equal(loading.primary, null);
    const error = friendsState(input({ snapshot: null, error: 'Friends could not connect. Please try again.' }));
    assert.equal(error.screen, 'error');
    assert.deepEqual(error.primary, { key: 'retry', label: 'Try again', in: 'footer' });
    assert.equal(error.errorNote, 'Friends could not connect. Please try again.');
  });

  test('before you join: Set up Friends is the one primary, privacy a link, Cloud cheer stand on the ground', () => {
    const s = friendsState(input({ snapshot: snap({ settings: DEFAULT_SOCIAL_SETTINGS }) }));
    assert.equal(s.screen, 'start');
    assert.deepEqual(s.primary, { key: 'setup', label: 'Set up Friends', in: 'footer' });
    assert.deepEqual(s.cloud, { mood: 'cheer', pose: 'stand', ground: 'ground' });
    if (s.screen !== 'start') return;
    assert.equal(s.privacyLink, 'Friends privacy');
    assert.equal(s.privateNote, 'Your recordings and text stay private.');
  });

  test('your circle: Cloud wink perch whatever the count or days left (condition 4)', () => {
    for (const count of [0, 2, 4]) {
      const s = friendsState(input({ snapshot: snap({ challenges: [challenge({ count })] }) }));
      assert.deepEqual(s.cloud, { mood: 'wink', pose: 'perch', ground: 'ground' });
    }
    assert.deepEqual(friendsState(input()).cloud, { mood: 'wink', pose: 'perch', ground: 'ground' });
  });

  test('an active challenge places Choose a French scene in the lead, one shared total, the week line under it', () => {
    const s = friendsState(input({ snapshot: snap({ friends: [person('f1', 'Léa', 'lea.b')], challenges: [challenge({})] }) }));
    assert.deepEqual(s.primary, { key: 'scene', label: 'Choose a French scene', in: 'lead' });
    if (s.screen !== 'circle') throw new Error('circle');
    const c = s.challenges[0]!;
    assert.equal(c.kind, 'active');
    if (c.kind !== 'active') return;
    assert.equal(c.lead, true);
    assert.equal(c.title, 'You and Léa');
    assert.equal(c.total, '2 of 4 conversations');
    assert.deepEqual([c.done, c.target], [2, 4]);
    assert.match(c.explain, /Any unfinished challenge simply ends with the week\./);
    assert.equal(c.leave, 'Leave challenge');
  });

  test('an action error takes the primary as Try again; the lead then leaves the challenge', () => {
    const s = friendsState(input({ error: 'That action could not finish. Please try again.', snapshot: snap({ challenges: [challenge({})] }) }));
    assert.deepEqual(s.primary, { key: 'retry', label: 'Try again', in: 'footer' });
    if (s.screen !== 'circle') throw new Error('circle');
    const c = s.challenges[0]!;
    assert.ok(c.kind === 'active' && c.lead === false);
  });

  test('pending and finished challenges keep the old words; only the first active one leads', () => {
    const s = friendsState(input({ snapshot: snap({ challenges: [
      challenge({ id: 'a', status: 'pending', incoming: true }), challenge({ id: 'b', status: 'pending', incoming: false, partner: 'Sam' }),
      challenge({ id: 'c', count: 4 }), challenge({ id: 'd' }), challenge({ id: 'e', count: 1 }),
    ] }) }));
    if (s.screen !== 'circle') throw new Error('circle');
    const [a, b, c, d, e] = s.challenges as [typeof s.challenges[0], typeof s.challenges[0], typeof s.challenges[0], typeof s.challenges[0], typeof s.challenges[0]];
    assert.deepEqual(a, { kind: 'pending', id: 'a', title: 'You and Léa', line: 'An invitation to learn together.', join: 'Join challenge', dismiss: { label: 'Decline', action: 'declineChallenge' } });
    assert.deepEqual(b, { kind: 'pending', id: 'b', title: 'You and Sam', line: 'Invitation sent. Your partner chooses whether to join.', join: null, dismiss: { label: 'Cancel invitation', action: 'leaveChallenge' } });
    assert.equal(c!.kind, 'finished');
    if (c!.kind === 'finished') {
      assert.equal(c.french, 'Un peu de français, ensemble.');
      assert.equal(c.share, 'Share our postcard');
      assert.equal(c.partner, 'Léa');
    }
    assert.ok(d!.kind === 'active' && d.lead);
    assert.ok(e!.kind === 'active' && !e.lead);
  });

  test('the doors: requests waiting is named; the empty circle invites, never a sample person', () => {
    const empty = friendsState(input());
    if (empty.screen !== 'circle') throw new Error('circle');
    assert.deepEqual(empty.doors.map((d) => d.title), ['Add friends', 'Privacy & notifications']);
    assert.deepEqual(empty.friends, []);
    assert.equal(empty.emptyCircle, 'Invite someone you know to practise French together.');
    assert.equal(empty.primary, null);
    const waiting = friendsState(input({ snapshot: snap({ requests: [{ id: 'r', username: 'sam', name: 'Sam', direction: 'incoming' }] }) }));
    if (waiting.screen !== 'circle') throw new Error('circle');
    assert.equal(waiting.doors[0]!.title, 'Add friends, requests waiting');
  });

  test('friend rows: by name, initial and username only, invite only without a challenge together', () => {
    const s = friendsState(input({ snapshot: snap({ friends: [person('f2', 'zoé', 'zoe'), person('f1', 'Léa', 'lea.b')], challenges: [challenge({})] }) }));
    if (s.screen !== 'circle') throw new Error('circle');
    assert.deepEqual(s.friends, [
      { id: 'f1', name: 'Léa', username: '@lea.b', initial: 'L', canInvite: false },
      { id: 'f2', name: 'zoé', username: '@zoe', initial: 'Z', canInvite: true },
    ]);
  });

  test('friend options: the four actions in order, the note, a required private reason clamped at 500', () => {
    const s = friendsState(input({ snapshot: snap({ friends: [person('f1', 'Léa', 'lea.b')] }) }));
    if (s.screen !== 'circle') throw new Error('circle');
    assert.deepEqual(s.options.actions, ['Invite to a shared challenge', 'Remove friend', 'Block this person', 'Report and block']);
    assert.equal(s.options.note, 'Removing or blocking also ends shared challenges. They will not be notified.');
    assert.equal(REASON_MAX, 500);
    assert.equal(reasonDraft('x'.repeat(600)).length, 500);
    assert.equal(canReport('   ', false), false);
    assert.equal(canReport('spam', true), false);
    assert.equal(canReport('spam', false), true);
  });

  test('notices: result kind out, three fixed reactions on others\' notices only, mark read, the empty line', () => {
    const notice = (id: string, kind: string, actorId: string, read = false, reactions: string[] = []) => ({ id, actor: 'Léa', actorId, kind, body: `b${id}`, read, week: '2026-12-14', reactions });
    const s = friendsState(input({ snapshot: snap({ notices: [notice('1', 'result', 'f1'), notice('2', 'milestone', 'f1', false, ['Bravo!']), notice('3', 'completion', 'me', true), notice('4', 'reaction', 'f1', true)] }) }));
    if (s.screen !== 'circle') throw new Error('circle');
    assert.deepEqual(s.notices.map((n) => n.id), ['2', '3', '4']);
    assert.equal(s.notices[0]!.week, 'Week of 2026-12-14');
    assert.deepEqual(s.notices[0]!.reactions, [{ label: 'Bravo!', on: true, lang: 'fr' }, { label: 'Bien joué!', on: false, lang: 'fr' }, { label: 'Nicely done', on: false, lang: undefined }]);
    assert.deepEqual(s.notices[1]!.reactions, []);
    assert.deepEqual(s.notices[2]!.reactions, []);
    assert.equal(s.markRead, 'Mark updates as read');
    assert.equal(s.noticesEmpty, null);
    const quiet = friendsState(input());
    if (quiet.screen !== 'circle') throw new Error('circle');
    assert.equal(quiet.markRead, null);
    assert.equal(quiet.noticesEmpty, 'Shared milestones and encouragement will appear here. Everyone controls what they share.');
  });

  test('updating and the share failure are said in words', () => {
    const s = friendsState(input({ busy: true, shareNote: 'The postcard could not be shared just now. Try again.' }));
    assert.equal(s.busyNote, 'Updating your circle…');
    assert.equal(s.shareNote, 'The postcard could not be shared just now. Try again.');
    assert.equal(friendsState(input()).busyNote, null);
  });
});
