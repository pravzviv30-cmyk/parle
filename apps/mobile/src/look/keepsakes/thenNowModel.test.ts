import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { THEN_NOW_LOOK_COPY, thenNowScreen } from './thenNowModel.ts';

describe('Then and now in the new look (batch 6b)', () => {
  test('loading: blocks, nothing filled', () => {
    assert.deepEqual(thenNowScreen({ read: 'loading', locked: false }), { state: 'loading', primary: null });
  });
  test('failed: one line and a filled retry (P1)', () => {
    assert.deepEqual(thenNowScreen({ read: 'failed', locked: false }), { state: 'failed', primary: 'retry' });
    assert.equal(THEN_NOW_LOOK_COPY.retry, 'Try again');
  });
  test('locked on Free: one quiet card with the plan pill, nothing filled', () => {
    assert.deepEqual(thenNowScreen({ read: 'ready', locked: true }), { state: 'locked', primary: null });
  });
  test('open: the rows, nothing filled (each row opens its scene)', () => {
    assert.deepEqual(thenNowScreen({ read: 'ready', locked: false }), { state: 'rows', primary: null });
  });
});
