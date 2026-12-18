/**
 * The controller ban (stage 6 plan, audit C1): a view under look/ renders a
 * controller hook and never reaches a purchase, an entitlement, a sign-in or a
 * store itself, so a rebuilt screen cannot re-implement one of those paths.
 * Written before any view exists, so the first view to break it fails here.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOOK = fileURLToPath(new URL('.', import.meta.url));

/** Import specifiers a look/ file may not name. */
export function bannedImport(specifier: string): string | null {
  if (/(^|\/)purchases(\/|$)/.test(specifier)) return 'purchases';
  if (/(^|\/)auth(\/|$)/.test(specifier)) return 'auth';
  if (/(^|\/)storage(\/|$)/.test(specifier)) return 'storage';
  if (/(^|\/)wall\/(useLaunchWall|launchWall|purchase|restore|settle)/i.test(specifier)) return 'the wall controller';
  if (/(^|\/)[^/]*store(\.tsx?)?$/i.test(specifier) || /(^|\/)[^/]*Store[A-Z][^/]*$/.test(specifier)) return 'a store module';
  if (/subscriptionRestore|useStoreRenewal|deleteAccountFlow/.test(specifier)) return 'an account or billing controller';
  if (/^(react-native-purchases|@react-native-async-storage\/async-storage|@supabase\/supabase-js)$/.test(specifier)) return 'a billing, storage or account package';
  return null;
}

function specifiers(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return [...code.matchAll(/(?:import|export)\s[^'"]*?from\s*(['"])([^'"]+)\1|import\s*(['"])([^'"]+)\3|import\s*\(\s*(['"])([^'"]+)\5\s*\)|require\(\s*(['"])([^'"]+)\7\s*\)/g)]
    .map((m) => m[2] ?? m[4] ?? m[6] ?? m[8]!);
}

function files(dir = LOOK): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...files(full));
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

describe('look/ may not import purchases, auth or store modules (audit C1)', () => {
  test('the ban sees each banned shape and lets the allowed ones through', () => {
    for (const bad of ['../purchases/restore.ts', '../../auth/useAuth.tsx', '../storage/scope.ts', '../review/store.ts',
      '../analytics/consentStore.ts', '../purchases/storeQueue.ts', '../settings/subscriptionRestore.ts', '../wall/useLaunchWall.ts',
      'react-native-purchases', '@react-native-async-storage/async-storage', '@supabase/supabase-js', '../auth/deleteAccountFlow.ts']) {
      assert.notEqual(bannedImport(bad), null, `${bad} got through`);
    }
    for (const ok of ['../palette.ts', './tokens.ts', 'react-native', '../journey/journeyView.ts', '../wall/wallCopy.ts', '../main/bTheme.tsx', '../nav/redesignReady.ts',
      // Stage 6 S7a: the controllers a rebuilt view renders instead.
      '../wall/useWallController.ts', '../settings/useDeleteAccount.ts',
      // Stage 6 S8a: the auth and onboarding controllers.
      '../../controllers/useSignIn.ts', '../../controllers/useGuestHandoff.ts', '../../controllers/onboardingOrder.ts']) {
      assert.equal(bannedImport(ok), null, `${ok} was banned`);
    }
    // The new room renders the conversation's controller (stage 6 S4a), so the ban must let it through.
    assert.equal(bannedImport('../../useConvoController.ts'), null, 'the conversation controller is banned under look/');
    // The new Drill renders the drill's controller (stage 6 S5a), so the ban must let it through.
    assert.equal(bannedImport('../../useDrillController.ts'), null, 'the drill controller is banned under look/');
    assert.deepEqual(specifiers(`import { a } from '../auth/x.ts';\nexport { b } from './y.ts';\nconst z = require('../purchases/z');\n// import q from '../storage/q';\nimport { c } from "../purchases/c";\nimport '../auth/effect';\nimport "../storage/side";\nconst d = await import("../wall/useLaunchWall");`),
      ['../auth/x.ts', './y.ts', '../purchases/z', '../purchases/c', '../auth/effect', '../storage/side', '../wall/useLaunchWall']);
  });

  test('no file under look/ names one', () => {
    const found = files();
    assert.ok(found.length > 0, 'look/ holds no source yet, so the ban proves nothing');
    for (const file of found) {
      for (const specifier of specifiers(readFileSync(file, 'utf8'))) {
        const why = bannedImport(specifier);
        assert.equal(why, null, `${file} imports ${specifier} (${why}); render a controller hook instead`);
      }
    }
  });
});
