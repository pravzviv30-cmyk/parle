import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wallLook, type WallLookInput } from './wallLookModel.ts';
import { wallAction, wallPages } from '../../wall/wallPages.ts';
import { WALL_DONE, YOURS_NEXT } from '../../wall/wallCopy.ts';

const base: WallLookInput = {
  entry: 'settings', locked: false, ownsWall: true, pendingRead: 'ready',
  success: null, confirmedGrant: false, holding: false, granted: false, grantReadPending: false,
  pending: null, unavailable: false, loading: false, page: 'plans', trial: false,
  label: 'Subscribe', chosenName: 'Core', ownPlan: false, busy: false, morph: 'idle',
  offer: { headline: 'Keep speaking with Luvani', lead: null, billed: '£99.99 a year', detail: 'About £8.33 a month. Save 33%', disclosure: 'Renews yearly.', benefits: [] },
  periods: [], tiers: [], account: null, brief: null, notice: null, outOfTime: null,
};
const success = { body: 'Core is yours.', rows: [{ key: 'Plan', value: 'Core' }] };

describe('The plans wall in the new look', () => {
  test('"you\'re all set" never shows without a confirmed entitlement', () => {
    assert.notEqual(wallLook({ ...base, granted: true, success, confirmedGrant: false }).kind, 'success');
    assert.equal(wallLook({ ...base, granted: true, success, confirmedGrant: true }).kind, 'success');
    assert.notEqual(wallLook({ ...base, granted: true, success, confirmedGrant: true, holding: true }).kind, 'success');
  });

  test('success has no close; proud hold card on the sun summary card', () => {
    const s = wallLook({ ...base, granted: true, success, confirmedGrant: true });
    assert.equal(s.close, false);
    assert.equal(s.title, 'You’re all set');
    assert.deepEqual(s.cloud, { mood: 'proud', pose: 'hold', item: 'card' });
    assert.equal(s.summaryTone, 'sun');
    assert.equal(s.primary?.act, 'speak');
  });

  test('loading draws blocks and no Cloud', () => {
    const s = wallLook({ ...base, loading: true });
    assert.equal(s.kind, 'loading');
    assert.equal(s.blocks, true);
    assert.equal(s.cloud, null);
    assert.equal(s.line, 'Checking your offer…');
    assert.equal(s.primary, null);
  });

  test('P1 states fill the retry', () => {
    const unread = wallLook({ ...base, pendingRead: 'unread' });
    assert.deepEqual([unread.kind, unread.primary?.label, unread.primary?.act], ['status-unread', 'Check purchase status again', 'recheckPending']);
    const failed = wallLook({ ...base, unavailable: true });
    assert.deepEqual([failed.kind, failed.primary?.act], ['unavailable', 'retry']);
    assert.equal(failed.quiet[0]?.label, 'Keep practising free');
    assert.deepEqual(failed.cloud, { mood: 'oops', pose: 'sit' });
  });

  test('the learner cannot change plans or buy again while checkout answers or its check is held', () => {
    const view = readFileSync(new URL('./WallView.tsx', import.meta.url), 'utf8');
    for (const state of [{ busy: true, morph: 'busy' }, { busy: false, holding: true, morph: 'done' }] as const) {
      const screen = wallLook({ ...base, ...state });
      assert.equal(screen.selectionDisabled, true);
      assert.equal(screen.primary?.disabled, true);
    }
    assert.equal(wallLook(base).selectionDisabled, false);
    assert.equal(view.match(/<Chip[^>]*disabled=\{state.selectionDisabled\}/g)?.length, 2);
  });

  test('the learner sees the restore result even when the store offers no plans', () => {
    const notice = { title: 'Restore purchases', body: 'The store could not finish that just now.', danger: false };
    const unavailable: WallLookInput = { ...base, unavailable: true, page: undefined, offer: null };
    assert.equal(wallLook({ ...unavailable, notice }).notice, notice);
    assert.equal(wallLook({ ...base, notice }).notice, notice);
    assert.equal(wallLook(unavailable).notice, null, 'a cancellation gives no notice');
    assert.equal(wallLook({ ...unavailable, notice, ownsWall: false }).notice, null);
    assert.equal(wallLook({ ...unavailable, notice, pending: { deferred: true } }).notice, null);
    const view = readFileSync(new URL('./WallView.tsx', import.meta.url), 'utf8');
    assert.match(view, /notice: w.notice/);
    assert.equal((view.match(/<Note/g) ?? []).length, 1);
  });

  test('the learner sees a disabled current-plan button and can still choose another plan', () => {
    const held = wallLook({ ...base, ownPlan: true, label: 'Your plan' });
    assert.equal(held.primary?.disabled, true);
    assert.equal(held.primary?.waiting, false);
    assert.equal(held.selectionDisabled, false);
    assert.equal(wallLook(base).primary?.disabled, false);
    const view = readFileSync(new URL('./WallView.tsx', import.meta.url), 'utf8');
    assert.match(view, /disabled: p\.disabled/);
  });

  test('checking is the one wait: think float, nothing filled', () => {
    const s = wallLook({ ...base, pendingRead: 'loading' });
    assert.deepEqual([s.kind, s.primary, s.cloud?.mood, s.cloud?.pose], ['checking', null, 'think', 'float']);
  });

  test('waiting for confirmation says do not buy again, calm stand', () => {
    const s = wallLook({ ...base, pending: { deferred: false } });
    assert.equal(s.kind, 'pending');
    assert.match(s.line ?? '', /Please do not buy again/);
    assert.deepEqual(s.cloud, { mood: 'calm', pose: 'stand' });
  });

  test('the doors: yours, lock, first week free, compare, out of time', () => {
    assert.deepEqual(wallLook({ ...base, page: 'yours', label: 'See the plans' }).cloud, { mood: 'show', pose: 'sit' });
    const yours = wallLook({ ...base, page: 'yours', label: 'See the plans' });
    assert.deepEqual(yours.quiet.map((q) => q.label), ['Keep practising free']);
    assert.deepEqual(wallLook({ ...base, entry: 'locked', locked: true }).cloud, { mood: 'curious', pose: 'stand' });
    assert.deepEqual(wallLook({ ...base, trial: true }).cloud, { mood: 'wave', pose: 'walk' });
    assert.deepEqual(wallLook(base).cloud, { mood: 'curious', pose: 'sit' });
    const out = wallLook({ ...base, entry: 'refused', page: 'yours', label: 'See the plans', outOfTime: { title: 'Speaking time used for now', message: 'm' } });
    assert.equal(out.kind, 'out-of-time');
    assert.equal(out.outOfTime?.heading, 'Speaking is paused for now');
  });

  test('L1: "Choose {plan}", never "Unlock with"; compare plans says no ". Save 33%"', () => {
    const s = wallLook({ ...base, entry: 'locked', locked: true, label: 'Unlock with Max', chosenName: 'Max' });
    assert.equal(s.primary?.label, 'Choose Max');
    assert.equal(wallLook(base).offer?.detail, 'About £8.33 a month');
    const view = readFileSync(new URL('./WallView.tsx', import.meta.url), 'utf8');
    assert.doesNotMatch(view, /Unlock with|Save \d/);
  });

  test('one primary at most per state, and the view never calls the store itself', () => {
    const inputs: WallLookInput[] = [base, { ...base, loading: true }, { ...base, unavailable: true }, { ...base, pendingRead: 'unread' },
      { ...base, pendingRead: 'loading' }, { ...base, pending: { deferred: true } }, { ...base, granted: true }, { ...base, ownsWall: false },
      { ...base, granted: true, success, confirmedGrant: true }, { ...base, page: 'yours' }];
    for (const input of inputs) {
      const s = wallLook(input);
      assert.ok(s.primary === null || typeof s.primary.label === 'string');
      assert.ok(!s.quiet.some((q) => q.label === s.primary?.label), `${s.kind} repeats its primary`);
    }
    const view = readFileSync(new URL('./WallView.tsx', import.meta.url), 'utf8');
    assert.equal(view.match(/useWallController\(/g)?.length, 1);
    assert.doesNotMatch(view, /FilledButton|Pressable|purchases\.|restorePurchases/);
  });
});

describe('the out-of-time wall after the S7b push review (stage 6 step 4)', () => {
  test('the refused wall offers a plans link only when the store returned a plans page (F1513)', () => {
    for (const storeHasPlans of [false, true]) {
      const pages = wallPages({ entry: 'refused', storeHasPlans });
      const label = wallAction(pages, 0) === 'to-plans' ? YOURS_NEXT : WALL_DONE;
      const out = wallLook({ ...base, entry: 'refused', page: pages[0], label, offer: null,
        outOfTime: { title: 'Speaking time used for now', message: 'm' } });
      assert.equal(out.primary?.act, 'leave');
      assert.equal(out.outOfTime?.quiet?.act ?? null, storeHasPlans ? 'plans' : null);
    }
  });

  test('out of time: free practice is the filled one, "See the plans" waits on the card, and the card\'s heading and Cloud are the page\'s only ones (F1513)', () => {
    const out = wallLook({ ...base, entry: 'refused', page: 'yours', label: 'See the plans', outOfTime: { title: 'Speaking time used for now', message: 'm' } });
    assert.deepEqual(out.primary, { label: 'Keep practising free', act: 'leave' });
    assert.equal(out.quiet.length, 0);
    assert.equal(out.cloud, null, 'the page draws Cloud over the card that already draws it');
    assert.ok(out.outOfTime?.cloud, 'the card lost its Cloud');
    assert.equal(out.title, null);
    assert.equal(out.line, null);
    assert.equal(out.outOfTime?.quiet?.label, 'See the plans');
    const labels = [out.primary?.label, ...out.quiet.map((q) => q.label), out.outOfTime?.quiet?.label];
    assert.equal(new Set(labels).size, labels.length, `a button says the same thing twice: ${labels.join(', ')}`);
  });
});
