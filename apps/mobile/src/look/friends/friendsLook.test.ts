/**
 * Friends in the new look keeps every action of today's page (the
 * social-systems review's binding conditions, stage 6 S3). Mirrors
 * tabs/FriendsTab.test.ts against FriendsView.tsx.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function stripComments(source: string): string {
  const noBlocks = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  return noBlocks.replace(/(^|[^:])\/\/.*$/gm, (_m, keep: string) => keep);
}
const VIEW = stripComments(readFileSync(new URL('./FriendsView.tsx', import.meta.url), 'utf8'));
const MODEL = stripComments(readFileSync(new URL('./friendsModel.ts', import.meta.url), 'utf8'));

describe('Friends in the new look keeps today\'s actions and shows no ranks', () => {
  test('the kept act(...) list survives in the view', () => {
    for (const kept of ["act('inviteChallenge'", "act('acceptChallenge'", "act('declineChallenge'", "act('leaveChallenge'", "act('remove'", "act('block'",
      "act('report', { id: f.id, reason: reason.trim() })", "act('react'", "act('read')", 'refresh']) {
      assert.ok(VIEW.includes(kept), `the redraw lost ${kept}`);
    }
  });

  test('no points, ranks or the points explanation anywhere', () => {
    for (const source of [VIEW, MODEL]) {
      assert.doesNotMatch(source, /person\.points|\.rank\b|rankedFriends|POINTS_EXPLANATION|weekly board|streak|minutes/i);
    }
  });

  test('the model orders by name, filters result notices and keeps the three fixed reactions', () => {
    assert.match(MODEL, /friendsByName\(s\.friends\)/);
    assert.match(MODEL, /notices\.filter\(n => n\.kind !== 'result'\)/);
    assert.match(MODEL, /REACTIONS\.map\(/);
  });

  test('block and report sit behind a labelled Friend options button; the doors and tabs go the old way', () => {
    // F1398: each friend's options button names the friend.
    assert.match(VIEW, /<IconButton label=\{`Options for \$\{f\.name\}`\}/);
    assert.match(VIEW, /nav\.navigate\('AddFriends'\)/);
    assert.match(VIEW, /nav\.navigate\('SocialSettings'\)/);
    assert.match(VIEW, /nav\.navigate\('Missions'\)/);
    assert.match(VIEW, /useBackToHome/);
    assert.doesNotMatch(VIEW, /navigate\('Tabs'/);
  });

  test('the challenge shows one shared total, never per person', () => {
    assert.match(VIEW, /<Bar /);
    assert.doesNotMatch(VIEW, /partnerCount|selfCount|yourCount/);
  });
});
