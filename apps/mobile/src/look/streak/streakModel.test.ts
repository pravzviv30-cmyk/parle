import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { streakLook } from './streakModel.ts';

describe('Streak in the new look (Streak, batch 6a)', () => {
  test('a run: proud sit on the sun band; below the fold Cloud peeks, calm; no filled button', () => {
    const s = streakLook({ read: 'ready', running: true, repair: false });
    assert.equal(s.state, 'run');
    assert.deepEqual(s.cloud, { mood: 'proud', pose: 'sit', ground: 'sun' });
    assert.deepEqual(s.foldCloud, { mood: 'calm', pose: 'peek', ground: 'surface' });
    assert.equal(s.primary, null);
  });
  test('no run yet: wave stand, and the one filled button starts the next scene', () => {
    const s = streakLook({ read: 'ready', running: false, repair: false });
    assert.equal(s.state, 'none');
    assert.deepEqual(s.cloud, { mood: 'wave', pose: 'stand', ground: 'sun' });
    assert.equal(s.primary, 'start');
  });
  test('a repair under way wins over the run: encourage sit on white, no filled button', () => {
    for (const running of [true, false]) {
      const s = streakLook({ read: 'ready', running, repair: true });
      assert.equal(s.state, 'repair');
      assert.deepEqual(s.cloud, { mood: 'encourage', pose: 'sit', ground: 'surface' });
      assert.equal(s.primary, null);
    }
  });
  test('could not be read: oops sit, "Read it again" is the one filled button (P1)', () => {
    const s = streakLook({ read: 'unread', running: false, repair: false });
    assert.equal(s.state, 'unread');
    assert.deepEqual(s.cloud, { mood: 'oops', pose: 'sit', ground: 'ground' });
    assert.equal(s.primary, 'retry');
    assert.equal(s.foldCloud, null);
  });
  test('loading: blocks only, no Cloud, no button (P5)', () => {
    const s = streakLook({ read: 'loading', running: true, repair: true });
    assert.deepEqual(s, { state: 'loading', cloud: null, foldCloud: null, primary: null });
  });
});
