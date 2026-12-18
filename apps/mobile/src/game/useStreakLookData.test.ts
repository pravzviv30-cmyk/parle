/**
 * The new Streak page's reads (stage 6 S6). The hook needs React Native, so
 * these pin its source: the same account fences as Journey's
 * (`tabs/useJourneyLookData.ts`), and no "Start" button naming a scene before
 * the scene read has answered (S6 push review, 2026-12-16).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const HOOK = readFileSync(new URL('./useStreakLookData.ts', import.meta.url), 'utf8').replace(/\s+/g, ' ');
const VIEW = readFileSync(new URL('../look/streak/StreakView.tsx', import.meta.url), 'utf8').replace(/\s+/g, ' ');

describe('useStreakLookData', () => {
  test('a read that answers after a sign-out or account switch is dropped', () => {
    assert.match(HOOK, /const scope = scopeGeneration\(\); const sameAccount = \(\): boolean => !cancelled && scopeGeneration\(\) === scope;/);
    assert.match(HOOK, /if \(sameAccount\(\)\) setWeek\(/, 'the week sentence lands on the next account');
    assert.match(HOOK, /if \(sameAccount\(\)\) setMissions\(/, 'the scene list lands on the next account');
  });

  test('the start button waits for the scene read and never names a guessed scene', () => {
    assert.match(HOOK, /useState<readonly MissionProgress\[\] \| null>\(null\)/, 'the scene list starts as an empty answer, so the first scene is a guess');
    assert.match(HOOK, /const start = missions === null \? null : emptyJourney\(missions, /);
    assert.match(HOOK, /start: start\?\.start \?\? null/);
    assert.match(VIEW, /: data\.start !== null \? \{ label: data\.start/, 'the page offers a start before the scene read answers');
  });

  test('a failed scene read says so and offers to try again', () => {
    assert.match(HOOK, /\.catch\(\(\) => \{ if \(sameAccount\(\)\) setMissionsFailed\(true\); \}\)/);
    assert.match(HOOK, /missionsFailed, /);
    assert.match(VIEW, /data\.missionsFailed \?/, 'a failed scene read leaves the page without a way on');
  });

  test('the start button acts only for the account that drew it', () => {
    assert.match(HOOK, /const owned = \(\) => scopeGeneration\(\) === currentScope;/);
    assert.match(HOOK, /if \(checking \|\| start === null \|\| !owned\(\)\) return;/);
    assert.match(HOOK, /void recheck\(\)\.then\(\(answered\) => \{ if \(!owned\(\)\) return;/);
  });
});
