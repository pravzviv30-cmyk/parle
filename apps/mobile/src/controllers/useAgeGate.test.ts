import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ageGateActions, ageGateView } from './useAgeGate.ts';
import { ageGate } from '../onboarding/answers.ts';

function world() {
  const state = { oldEnough: null as boolean | null, passes: 0 };
  const passed = { current: false };
  const deps = { passed, setOldEnough: (v: boolean) => { state.oldEnough = v; }, onPass: () => { state.passes += 1; } };
  return { state, deps };
}

describe('the age gate controller', () => {
  test('deny shows the refusal and hides the answers, and never passes', () => {
    const { state, deps } = world();
    assert.deepEqual(ageGateView(null), { refusal: null, showAnswers: true });
    ageGateActions(deps).deny();
    assert.equal(state.oldEnough, false);
    assert.deepEqual(ageGateView(state.oldEnough), { refusal: ageGate(false).refusal, showAnswers: false });
    assert.equal(state.passes, 0);
  });
  test('confirm calls onPass exactly once on a double tap', () => {
    const { state, deps } = world();
    const actions = ageGateActions(deps);
    actions.confirm();
    actions.confirm();
    ageGateActions(deps).confirm();
    assert.equal(state.passes, 1);
    assert.equal(state.oldEnough, true);
    assert.deepEqual(ageGateView(true), { refusal: null, showAnswers: true });
  });
});
