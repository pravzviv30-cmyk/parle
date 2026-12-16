import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { WEEK_COPY, weekScreen } from './weekModel.ts';

describe('Your week in the new look (batch 6b)', () => {
  test('loading: blocks, no Cloud, no button', () => {
    assert.deepEqual(weekScreen({ read: 'loading', story: false, page: 0 }), { state: 'loading', cloud: null, primary: null, quiet: [] });
  });
  test('failed: "Try loading your week again" filled (P1)', () => {
    const s = weekScreen({ read: 'failed', story: false, page: 0 });
    assert.deepEqual([s.state, s.primary, s.cloud], ['failed', 'retry', null]);
    assert.equal(WEEK_COPY.retry, 'Try loading your week again');
  });
  test('nothing yet: calm float, "Choose a scene" filled', () => {
    const s = weekScreen({ read: 'ready', story: false, page: 0 });
    assert.deepEqual([s.state, s.cloud, s.primary], ['nothing', { mood: 'calm', pose: 'float' }, 'choose']);
  });
  test('first page: wink stand, "Next" filled', () => {
    const s = weekScreen({ read: 'ready', story: true, page: 0 });
    assert.deepEqual([s.state, s.cloud, s.primary, s.quiet], ['first', { mood: 'wink', pose: 'stand' }, 'next', []]);
  });
  test('second page: wave walk, one filled "Done", "Choose a scene" and "Previous" quiet', () => {
    const s = weekScreen({ read: 'ready', story: true, page: 1 });
    assert.deepEqual([s.state, s.cloud, s.primary, s.quiet], ['second', { mood: 'wave', pose: 'walk' }, 'done', ['choose', 'previous']]);
  });
  test('never a comparison with last week: no copy line names last week', () => {
    for (const line of Object.values(WEEK_COPY)) assert.doesNotMatch(line, /last week|than|fewer|less|more than/i);
  });
});
