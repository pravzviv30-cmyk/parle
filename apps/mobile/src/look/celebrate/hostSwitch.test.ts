import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const host = readFileSync(new URL('../../celebrate/CelebrationHost.tsx', import.meta.url), 'utf8').replace(/\s+/g, ' ');

describe('CelebrationHost draws the new look only behind the ready list (S6)', () => {
  test('the takeover switches on CelebrationTakeover, the purchase card and the default stay old', () => {
    assert.match(host, /lookFor\('CelebrationTakeover'\) === 'new' && takeoverLook\(current\.card\.type, false\) !== null \? <LookScope look="new"><LookTakeover /);
    assert.match(host, /: current !== null && <Takeover key=\{current\.card\.id\}/);
  });
  test('the toast switches on CelebrationToast; the old toast is the default', () => {
    assert.match(host, /lookFor\('CelebrationToast'\) === 'new' \? <LookScope look="new"><LookToast /);
    assert.match(host, /: <Toast key=\{toast\.id\} item=\{toast\} onDone=\{queue\.toastDone\} \/>/);
  });
  test('the new takeover never dismisses itself: only Continue (or back once ready) calls onContinue', () => {
    const view = readFileSync(new URL('./LookTakeover.tsx', import.meta.url), 'utf8');
    assert.equal((view.match(/onContinue\(card\.id\)/g) ?? []).length, 2);
    // `[^;]*`, not `[^)]*`: the arrow's own `()` ended the old pattern before it
    // could reach a timer's body, so it could never fail (S6 push review).
    const timer = /setTimeout\([^;]*onContinue/;
    assert.match('setTimeout(() => onContinue(card.id), 3000);', timer, 'the guard cannot see a timer that dismisses the card');
    assert.doesNotMatch(view, timer);
  });
});
