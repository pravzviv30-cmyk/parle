/**
 * The drill's controller (stage 6 S5a, audit C1): the sitting's state, its
 * effects and every write it makes live in one hook, `useDrillController`, so
 * the rebuilt Drill under look/ renders the same controller the old screen
 * does and cannot re-implement a grade, a settle or a save. There is no
 * renderer in this workspace (docs/TESTING.md), so, like the drill's other
 * contracts, this reads the source.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { drillSource, readSrc } from './testing/drillSource.ts';

const strip = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const CONTROLLER_PATH = 'useDrillController.ts';

/** The import specifiers a file names, with whether each is type-only. */
function imports(source: string): { from: string; typeOnly: boolean }[] {
  return [...strip(source).matchAll(/import\s+(type\s+)?([\s\S]*?)\s+from\s+'([^']+)'/g)].map((m) => ({
    from: m[3]!,
    typeOnly: m[1] !== undefined || /^\{\s*(type\s+\w+\s*,?\s*)+\}$/.test(m[2]!.trim()),
  }));
}

/** Every call that writes, records, settles or sends something for a drill sitting. */
const WRITES = [
  'gradeCards(',
  'completePracticeSitting(',
  'savePracticeSession(',
  'clearPracticeSession(',
  'recoverPracticeCompletion(',
  'settleSitting(',
  'recordActivity(',
  'setMicSuppressed(',
  'keepInPhrasebook(',
  'scoreRecordedAttempt(',
  'judgeOwnWords(',
  'transcribeRecordedAttempt(',
  'consumeRecording(',
];

describe('the drill runs on one controller the new view can share (stage 6 S5a)', () => {
  test('the controller is its own module and exports useDrillController', () => {
    assert.ok(existsSync(new URL(`./${CONTROLLER_PATH}`, import.meta.url)), `${CONTROLLER_PATH} is missing`);
    assert.match(strip(readSrc(CONTROLLER_PATH)), /export function useDrillController\(/);
  });

  test('the controller draws nothing: no JSX, no react-native, no theme, no component', () => {
    // A .ts file cannot hold JSX, so typecheck keeps it from drawing.
    assert.match(CONTROLLER_PATH, /\.ts$/, 'the controller is a .tsx file, so it can draw');
    const source = readSrc(CONTROLLER_PATH);
    for (const { from, typeOnly } of imports(source)) {
      assert.notEqual(from, 'react-native', 'the controller imports react-native');
      assert.doesNotMatch(from, /(^|\/)(theme|bTheme|layout|components)\.tsx?$/, `the controller imports a look: ${from}`);
      if (/\.tsx$/.test(from)) assert.ok(typeOnly, `the controller imports a component, not only its type: ${from}`);
    }
  });

  test('every write the sitting makes lives in the controller, none in the screen', () => {
    const controller = strip(readSrc(CONTROLLER_PATH));
    const screen = strip(readSrc('DrillScreen.tsx'));
    for (const call of WRITES) {
      assert.ok(controller.includes(call), `the controller no longer makes ${call}…), so this list is stale`);
      assert.ok(!screen.includes(call), `DrillScreen makes ${call}…) itself instead of through the controller`);
    }
  });

  test('the screen renders the controller and holds no state, ref or effect of its own', () => {
    const screen = strip(readSrc('DrillScreen.tsx'));
    assert.match(screen, /= useDrillController\(\{/, 'DrillScreen does not render the controller');
    assert.doesNotMatch(screen, /\buse(State|Ref|Callback|Memo|Reducer)\(/, 'DrillScreen keeps state of its own');
    // FinishFelt's one tap is the only effect a view keeps: it is the finish felt, not the sitting.
    assert.equal((screen.match(/\buseEffect\(/g) ?? []).length, 1, 'DrillScreen runs an effect beyond FinishFelt');
    for (const { from } of imports(readSrc('DrillScreen.tsx'))) {
      assert.doesNotMatch(from, /(^|\/)(storage|speech|purchases|auth)\/|store\.ts$|sessionStore|settle\.ts$|activity\.ts$|phraseSaved\.ts$/,
        `DrillScreen reaches a write module itself: ${from}`);
    }
  });

  test('a view under look/ may import the controller (the controller ban names no drill path)', () => {
    assert.doesNotMatch(`../${CONTROLLER_PATH}`, /(^|\/)(purchases|auth|storage)(\/|$)|(^|\/)[^/]*store(\.tsx?)?$/i);
  });

  test('the drill pins read the screen, its controller and its kinds together', () => {
    const all = drillSource();
    assert.ok(all.includes('export function DrillScreen('), 'drillSource() lost the screen');
    assert.ok(all.includes('export function useDrillController('), 'drillSource() does not read the controller, so the pins that moved with the logic read nothing');
  });
});
