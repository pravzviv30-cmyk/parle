import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { subscriptionLook, type SubscriptionLookInput } from './subscriptionLookModel.ts';

const free: SubscriptionLookInput = { view: { kind: 'free', title: 'Free', period: 'Your next free conversation is ready Friday.', band: 'Plenty left' }, store: { restoreLabel: 'Restore purchases' }, storeLine: null };
const paid: SubscriptionLookInput = { view: { kind: 'paid', title: 'Core', band: 'Plenty left', minutes: 'Fresh minutes on 3 January.', renewal: 'Renews 3 January, £99.99' }, store: { restoreLabel: 'Restore purchases' }, storeLine: 'The store could not finish that just now. Nothing was changed, and you can try later.' };
const unknown: SubscriptionLookInput = { view: { kind: 'unknown', title: 'We couldn’t check your plan', body: 'Your saved learning is safe. Check your connection and try again.' }, store: { restoreLabel: 'Restore purchases' }, storeLine: null };

describe('Subscription in the new look', () => {
  test('the unknown state never reads "Free"', () => {
    const s = subscriptionLook(unknown);
    assert.doesNotMatch(JSON.stringify(s), /\bFree\b/);
    assert.equal(s.kind, 'unknown');
  });

  test('could not check: P1 "Try again" filled, oops sit', () => {
    const s = subscriptionLook(unknown);
    assert.deepEqual(s.primary, { label: 'Try again', act: 'retry' });
    assert.deepEqual(s.cloud, { mood: 'oops', pose: 'sit' });
  });

  test('Free: show sit, the period printed once, nothing filled', () => {
    const s = subscriptionLook(free);
    assert.deepEqual(s.cloud, { mood: 'show', pose: 'sit' });
    assert.equal(JSON.stringify(s).split(free.view.kind === 'free' ? free.view.period : '').length - 1, 1);
    assert.equal(s.primary, null);
  });

  test('Core with a failed restore: proud hold card, the store\'s line shown, restore quiet', () => {
    const s = subscriptionLook(paid);
    assert.deepEqual(s.cloud, { mood: 'proud', pose: 'hold', item: 'card' });
    assert.equal(s.storeLine, paid.storeLine);
    assert.equal(s.primary, null);
    assert.ok(s.rows.some((r) => r.act === 'restore'));
    assert.deepEqual(s.rows.map((r) => r.act), ['manage', 'plans', 'restore']);
  });

  test('checking draws blocks and no Cloud; one primary at most; a plain back', () => {
    const s = subscriptionLook({ ...free, view: { kind: 'checking' } });
    assert.equal(s.blocks, true);
    assert.equal(s.cloud, null);
    for (const input of [free, paid, unknown]) assert.ok(subscriptionLook(input).primary === null || subscriptionLook(input).kind === 'unknown');
    const view = readFileSync(new URL('./SubscriptionView.tsx', import.meta.url), 'utf8');
    assert.doesNotMatch(view, /FilledButton|Pressable|Back to Settings/);
    assert.match(view, /onBack=/);
  });
});

describe('the subscription page after the S7b push review (stage 6 step 4)', () => {
  test('while the plan is being read, the waiting blocks are one element a screen reader announces (F1516)', () => {
    const view = readFileSync(new URL('./SubscriptionView.tsx', import.meta.url), 'utf8');
    assert.match(view, /\{state\.blocks \? <View style=\{\{ gap: 8 \}\} accessible accessibilityLabel=\{state\.body \?\? undefined\}>/);
  });
});
