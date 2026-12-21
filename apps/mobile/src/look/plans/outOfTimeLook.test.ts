import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { outOfTimeLook, OUT_OF_TIME_HEADING } from './outOfTimeLook.ts';

const words = { title: "You've used your free conversation", message: 'Your next free conversation is ready tomorrow. Until then, practise offline.' };

describe('Out of time in the new look', () => {
  test('one heading over the state\'s own title and message, passed in', () => {
    const s = outOfTimeLook({ words, paying: false });
    assert.equal(s.heading, 'Speaking is paused for now');
    assert.equal(OUT_OF_TIME_HEADING, s.heading);
    assert.equal(s.title, words.title);
    assert.equal(s.message, words.message);
  });

  test('free: free practice filled, "See the plans" quiet', () => {
    const s = outOfTimeLook({ words, paying: false });
    assert.deepEqual(s.primary, { label: 'Keep practising free', act: 'practice' });
    assert.deepEqual(s.quiet, { label: 'See the plans', act: 'plans' });
  });

  test('paying learner: the plans filled, free practice quiet', () => {
    const s = outOfTimeLook({ words, paying: true });
    assert.deepEqual(s.primary, { label: 'See the plans', act: 'plans' });
    assert.deepEqual(s.quiet, { label: 'Keep practising free', act: 'practice' });
  });

  test('the card draws no filled button and imports no purchases module (words are passed in)', () => {
    const card = readFileSync(new URL('./OutOfTimeCard.tsx', import.meta.url), 'utf8');
    assert.doesNotMatch(card, /FilledButton|purchases\//);
  });
});
