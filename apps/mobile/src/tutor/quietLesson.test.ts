import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const routes = read('../nav/RootNavigator.tsx');

test('offline lessons preserve the chosen text mode', () => {
  assert.match(routes, /textMode=\{textMode\}/);
  assert.doesNotMatch(routes, /<SessionScreen|import \{ SessionScreen \}/);
  assert.match(routes, /if \(!live \|\| user === null\) return/);
  assert.match(routes, /<LocalPracticeCard/);
});

test('a failed rehearsal plan check can retry without clearing the draft', () => {
  const screen = read('./RealMomentScreen.tsx');
  assert.match(screen, /label="Check my plan again" onPress=\{\(\) => setPlanAttempt/);
  assert.match(screen, /\[user, planAttempt, momentsAttempt\]/);
  assert.match(screen, /if \(cancelled\) return;/);
});
