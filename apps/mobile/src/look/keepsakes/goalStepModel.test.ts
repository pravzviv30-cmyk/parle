import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { goalStepScreen } from './goalStepModel.ts';

describe('Goal step in the new look (batch 6b)', () => {
  test('the goal is gone: the old words, no Cloud, its one way on filled', () => {
    const s = goalStepScreen({ goal: false, suggestion: true, read: 'loaded', trail: 0 });
    assert.deepEqual([s.state, s.cloud, s.primary, s.card], ['gone', null, 'openMemory', 'none']);
  });
  test('one thing to try: encourage perch on the sun card, start filled, the full card', () => {
    const s = goalStepScreen({ goal: true, suggestion: true, read: 'loaded', trail: 0 });
    assert.deepEqual([s.state, s.cloud, s.primary, s.card, s.trail], ['ready', { mood: 'encourage', pose: 'perch' }, 'start', 'full', 'empty']);
  });
  test('activity not read: oops sit, the card shortened so the failed part is in view, retry filled (P1)', () => {
    const s = goalStepScreen({ goal: true, suggestion: true, read: 'unread', trail: 0 });
    assert.deepEqual([s.state, s.cloud, s.primary, s.card, s.trail], ['unread', { mood: 'oops', pose: 'sit' }, 'retry', 'short', 'unread']);
  });
  test('loading: blocks for the trail, no Cloud, the start still filled', () => {
    const s = goalStepScreen({ goal: true, suggestion: true, read: 'loading', trail: 0 });
    assert.deepEqual([s.state, s.cloud, s.trail, s.primary], ['loading', null, 'blocks', 'start']);
  });
  test('a trail draws its rows', () => {
    assert.equal(goalStepScreen({ goal: true, suggestion: true, read: 'loaded', trail: 2 }).trail, 'rows');
  });
  test('no suggestion: no card and no start; nothing filled', () => {
    const s = goalStepScreen({ goal: true, suggestion: false, read: 'loaded', trail: 0 });
    assert.deepEqual([s.card, s.primary], ['none', null]);
  });
});
