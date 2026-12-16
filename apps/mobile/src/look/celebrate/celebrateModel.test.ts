import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { TAKEOVER_ORDER } from '../../celebrate/events.ts';
import { TOAST_LOOK, takeoverLook } from './celebrateModel.ts';

describe('The takeovers and the toast in the new look (Streak batch 6a, Sheets 8a)', () => {
  test('each of the four moments has its Cloud, on the sun', () => {
    assert.deepEqual(takeoverLook('streak-extended', false)?.cloud, { mood: 'cheer', pose: 'jump' });
    assert.deepEqual(takeoverLook('streak-milestone', false)?.cloud, { mood: 'wow', pose: 'stand' });
    assert.deepEqual(takeoverLook('level-up', false)?.cloud, { mood: 'proud', pose: 'hold', item: 'card' });
    assert.deepEqual(takeoverLook('badge-earned', false)?.cloud, { mood: 'wink', pose: 'perch' });
    for (const type of ['streak-extended', 'streak-milestone', 'level-up', 'badge-earned'] as const) assert.equal(takeoverLook(type, false)?.ground, 'sun');
  });
  test('only a badge keeps its medal', () => {
    assert.equal(takeoverLook('badge-earned', false)?.medal, true);
    assert.equal(takeoverLook('level-up', false)?.medal, false);
  });
  test('the purchase card is not one of the four: it keeps the old drawing', () => {
    assert.equal(takeoverLook('purchase-confirmed', false), null);
  });
  test('Reduce Motion: a still card, no entrance; otherwise a fade', () => {
    for (const type of TAKEOVER_ORDER) {
      const look = takeoverLook(type, true);
      if (look) assert.equal(look.entrance, 'none');
    }
    assert.equal(takeoverLook('level-up', false)?.entrance, 'fade');
  });
  test('the toast: wink sit at 40 in the pill, over the pinned footer', () => {
    assert.deepEqual(TOAST_LOOK, { mood: 'wink', pose: 'sit', size: 40, overFooter: true });
  });
});
