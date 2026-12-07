import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('the retired map and French wall pages have no source, renderer or analytics page', () => {
  for (const name of ['wallMap.ts', 'wallFrench.ts', 'WallMapPage.tsx', 'WallFrenchPage.tsx']) {
    assert.equal(existsSync(new URL(name, import.meta.url)), false, `${name} must stay retired`);
  }
  const screen = readFileSync(new URL('WallScreen.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(screen, /WallMapPage|WallFrenchPage|wallMap\(|wallFrench\(/);
  const pages = readFileSync(new URL('wallPages.ts', import.meta.url), 'utf8');
  assert.match(pages, /export type WallPage = 'yours' \| 'plans';/);
  const events = readFileSync(new URL('../analytics/track.ts', import.meta.url), 'utf8');
  assert.match(events, /name: 'wall_page_seen'; properties: \{ page: 'yours' \| 'plans'; index: number \}/);
});
