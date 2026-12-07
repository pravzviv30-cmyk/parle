import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Rewritten 2026-09-27 (notebook Phase 3, B1). The four momentum tiles left
// Today with the seven-dot rail: a first run met four empty tiles, and the
// "Practice time" tile said "Ready when you are". The optional target keeps its
// door on Profile, and the week is two plain sentences instead.
test('the four tiles and the seven-dot rail are gone from Today, and no pace card came back in their place', () => {
  const home = readFileSync(fileURLToPath(new URL('../tabs/HomeTab.tsx', import.meta.url)), 'utf8');
  assert.ok(!existsSync(fileURLToPath(new URL('./HomeMomentum.tsx', import.meta.url))), 'the four-tile block still ships and nothing on Today draws it');
  for (const gone of ['HomeMomentum', 'momentumFrom', 'WeekRail', 'Today, at your pace', 'usefulPace', 'Ready when you are']) {
    assert.ok(!home.includes(gone), `Today still carries ${gone}`);
  }
});
