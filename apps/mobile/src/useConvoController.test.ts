/**
 * The conversation's controller (stage 6 S4a, audit C1): the room's state, its
 * effects and every write it makes live in one hook, `useConvoController`, so
 * the rebuilt room under look/ renders the same controller the old screen does
 * and cannot re-implement a settle, a bank or a completion. There is no
 * renderer in this workspace (docs/TESTING.md), so, like the room's other
 * contracts, this reads the source.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { convoSource, readSrc } from './testing/convoSource.ts';

const strip = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const CONTROLLER_PATH = 'useConvoController.ts';

/** The import specifiers a file names, with whether each is type-only. */
function imports(source: string): { from: string; typeOnly: boolean }[] {
  return [...strip(source).matchAll(/import\s+(type\s+)?([\s\S]*?)\s+from\s+'([^']+)'/g)].map((m) => ({
    from: m[3]!,
    typeOnly: m[1] !== undefined || /^\{\s*(type\s+\w+\s*,?\s*)+\}$/.test(m[2]!.trim()),
  }));
}

/** Hook calls written after the view's first early return; a hook there would change the call order. */
function hooksBelowFirstReturn(view: string): string[] {
  const first = view.indexOf("if (safety.kind === 'stop') {");
  assert.notEqual(first, -1, 'the first early return moved; this check reads nothing');
  return [...view.slice(first).matchAll(/\b(use[A-Z]\w*)\(/g)].map((m) => m[1]!);
}

/** Every call that writes, records, settles, banks or sends something for a conversation. */
const WRITES = [
  'recordMissionCompletion(',
  'recordScenarioProgress(',
  'markPackContinued(',
  'recordRevisitStarted(',
  'recordGoalStepStarted(',
  'settleSitting(',
  'recordActivity(',
  'bankPractice',
  'journalPractice(',
  'journalDrills(',
  'mergeExercises(',
  'trackProductEvent(',
  'markCoachMarkSeen(',
  'markConversationDone(',
  'noteLeftEarly',
  'withAgeStop(',
  'holdCelebrations(',
  'useLiveSession(',
];

describe('the conversation runs on one controller the new room can share (stage 6 S4a)', () => {
  test('the controller is its own module and exports useConvoController', () => {
    assert.ok(existsSync(new URL(`./${CONTROLLER_PATH}`, import.meta.url)), `${CONTROLLER_PATH} is missing`);
    assert.match(strip(readSrc(CONTROLLER_PATH)), /export function useConvoController\(/);
    assert.match(strip(readSrc(CONTROLLER_PATH)), /export type ConvoProps = \{/);
  });

  test('the conversation controller draws nothing: no react-native view, no theme, no component', () => {
    const source = readSrc(CONTROLLER_PATH);
    for (const { from, typeOnly } of imports(source)) {
      if (from === 'react-native') {
        assert.match(strip(source), /import \{ AppState \} from 'react-native';/, 'the controller imports a react-native view');
        continue;
      }
      assert.doesNotMatch(from, /(^|\/)(theme|bTheme|layout|components)\.tsx?$/, `the controller imports a look: ${from}`);
      if (/\.tsx$/.test(from) && !/ProfileContext\.tsx$/.test(from)) assert.ok(typeOnly, `the controller imports a component, not only its type: ${from}`);
    }
  });

  test('every write the conversation makes lives in the controller, none in the screen', () => {
    const controller = strip(readSrc(CONTROLLER_PATH));
    const screen = strip(readSrc('ConvoScreen.tsx'));
    for (const call of WRITES) {
      assert.ok(controller.includes(call), `the controller no longer makes ${call}…), so this list is stale`);
      assert.ok(!screen.includes(call), `ConvoScreen makes ${call}…) itself instead of through the controller`);
    }
  });

  test('the conversation screen renders the controller once and holds no state, ref or effect of its own', () => {
    const screen = strip(readSrc('ConvoScreen.tsx'));
    assert.equal((screen.match(/useConvoController\(/g) ?? []).length, 1, 'ConvoScreen does not render exactly one controller');
    assert.doesNotMatch(screen, /\buse(State|Ref|Callback|Memo|Reducer|Effect|LayoutEffect)\(/, 'ConvoScreen keeps state or effects of its own');
    for (const { from } of imports(readSrc('ConvoScreen.tsx'))) {
      assert.doesNotMatch(from, /(^|\/)(storage|speech|purchases|auth)\/|store\.ts$|marks\.ts$|settle\.ts$|activity\.ts$|journal\.ts$|track\.ts$|launchWallSeen\.ts$/,
        `ConvoScreen reaches a write module itself: ${from}`);
    }
  });

  test('the conversation view calls every hook above its first early return', () => {
    assert.deepEqual(hooksBelowFirstReturn(strip(readSrc('ConvoScreen.tsx'))), []);
    assert.deepEqual(hooksBelowFirstReturn("const a = useA();\n  if (safety.kind === 'stop') {\n  }\n  const b = useConvoController(props);"), ['useConvoController']);
  });

  test('the conversation pins read the screen and its controller together', () => {
    const all = convoSource();
    assert.ok(all.includes('export function ConvoScreen('), 'convoSource() lost the screen');
    assert.ok(all.includes('export function useConvoController('), 'convoSource() does not read the controller');
  });
});
