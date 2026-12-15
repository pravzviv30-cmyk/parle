/**
 * Stage 6 S7a (audit C1): the wall's purchase, restore and settle live in one
 * controller hook, `useWallController`, that the old view renders today and the
 * new view renders in S7b. Nothing changed in what the wall does: the money
 * functions moved byte for byte, and `moneyUntouched.test.ts` pins them in the
 * controller by the same hashes they had in the screen.
 *
 * There is no renderer in this suite, so the seam is read as source.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doorChange, wallPages, type WallEntry, type WallPage } from './wallPages.ts';

const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const code = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Hook calls written after the view's first early return; a hook there would change the call order. */
function hooksBelowFirstReturn(view: string): string[] {
  const first = view.indexOf('if (!ownsWall) return (');
  assert.notEqual(first, -1, 'the first early return moved; this check reads nothing');
  return [...view.slice(first).matchAll(/\b(use[A-Z]\w*)\(/g)].map((m) => m[1]!);
}

/** Every call through which the wall reaches the store, the server or the checkout fence. */
const STORE_CALLS = [
  'purchases.purchase(', 'purchases.offering(', 'purchases.storeHolds(', 'settleStoreAction(', 'restorePurchases(',
  'beginPendingPurchase(', 'clearPendingPurchase(', 'markPendingDeferred(', 'loadPendingPurchase(', 'fetchBillingStatus(', 'refreshBilling(',
];

describe('the wall renders one controller (stage 6 S7a, audit C1)', () => {
  test('the old view reaches no purchase, account, storage or store call itself', () => {
    const view = code(read('./WallScreen.tsx'));
    const imports = [...view.matchAll(/from\s*'([^']+)'/g)].map((m) => m[1]!);
    for (const specifier of imports) {
      assert.doesNotMatch(specifier, /(^|\/)(purchases|auth|storage)\//, `WallScreen imports ${specifier}; render the controller instead`);
    }
    for (const call of STORE_CALLS) assert.ok(!view.includes(call), `WallScreen calls ${call} itself`);
    assert.equal((view.match(/useWallController\(/g) ?? []).length, 1, 'the view does not render exactly one wall controller');
  });

  test('the view calls every hook above its first early return, so hooks run in one order on every render', () => {
    assert.deepEqual(hooksBelowFirstReturn(code(read('./WallScreen.tsx'))), []);
    // The check sees a hook moved below the return.
    assert.deepEqual(hooksBelowFirstReturn('const a = useA();\n  if (!ownsWall) return (\n  );\n  const b = useWallController({});'), ['useWallController']);
  });

  test('the controller holds every store call the wall makes, and draws nothing', () => {
    const controller = code(read('./useWallController.ts'));
    for (const call of STORE_CALLS) assert.ok(controller.includes(call), `the controller lost ${call}`);
    for (const fn of ['settle', 'buy', 'restore', 'checkAcceptedPurchase', 'startAgain']) {
      assert.equal((controller.match(new RegExp(`  const ${fn} = async \\(`, 'g')) ?? []).length, 1, `${fn} is not defined once in the controller`);
    }
    assert.doesNotMatch(controller, /from 'react-native'|useMainAppearance|StyleSheet/, 'the controller reaches for how the wall looks');
  });
});

describe('each wall door keeps its own rule (audit H4)', () => {
  test('each door shows its own pages, with a store and without one', () => {
    const doors: Record<WallEntry, [readonly WallPage[], readonly WallPage[]]> = {
      launch: [['plans'], ['yours']],
      locked: [['plans'], ['yours']],
      settings: [['plans'], []],
      'path-complete': [['plans'], ['yours']],
      refused: [['yours', 'plans'], ['yours']],
      recap: [['yours', 'plans'], ['yours']],
    };
    for (const [entry, [withStore, without]] of Object.entries(doors) as [WallEntry, [readonly WallPage[], readonly WallPage[]]][]) {
      assert.deepEqual(wallPages({ entry, storeHasPlans: true }), withStore, `${entry} with a store`);
      assert.deepEqual(wallPages({ entry, storeHasPlans: false }), without, `${entry} without a store`);
    }
  });

  test('the controller decides pages, suggestion and brief by the door it was handed, and starts a new door afresh', () => {
    const controller = code(read('./useWallController.ts'));
    assert.match(controller, /const pages = wallPages\(\{ entry, storeHasPlans \}\);/);
    assert.match(controller, /wallSuggestion\(planRows, goal, status, entry === 'locked' \? feature : null, entry === 'locked' && unlock === 'collections' \? 'starter' : null\)/);
    assert.match(controller, /effectiveSelection\(planRows, selected, suggestion, entry === 'locked' && feature !== null \? requiredPlan\(feature\) : 'starter'\)/);
    assert.match(controller, /doorChange\(door\.current, \{ entry, feature: feature \?\? unlock \}, touched\.current\)/);
    assert.deepEqual(doorChange({ entry: 'launch', feature: null }, { entry: 'locked', feature: 'Fixes' }, false), { resetIndex: true, clearSelection: true });
    assert.deepEqual(doorChange({ entry: 'launch', feature: null }, { entry: 'locked', feature: 'Fixes' }, true), { resetIndex: true, clearSelection: false });
  });

  test('the launch and first-run doors are opened by their own controller, never by the wall', () => {
    // When the launch door and the D13 path-complete door open is launchWall.ts's
    // rule, run with fakes in launchWall.test.ts; the wall only answers the door.
    for (const file of ['./useWallController.ts', './WallScreen.tsx']) {
      assert.doesNotMatch(code(read(file)), /launchWall|LaunchWall|navigate\('Wall'/, `${file} decides when a door opens`);
    }
  });
});
