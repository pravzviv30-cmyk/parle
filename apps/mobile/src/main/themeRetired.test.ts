/**
 * The device theme choice is retired (stage 6 MF, founder 2026-12-16: one theme,
 * Mélange). Citron and Corail were a choice on the phone, stored under
 * `@luvani/look-theme/v1` and offered by a Settings row shown only with the
 * redesign flag on. The flag was pinned off in staging and production, so no
 * learner's phone holds the key and nothing migrates it (docs/STATE_AND_STORAGE.md).
 * These tests keep the choice from coming back by the back door.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const APP = join(SRC, '..', 'App.tsx');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...sources(full));
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

describe('one theme: the device choice is gone (MF)', () => {
  test('the store and its hook are deleted, and nothing imports them', () => {
    assert.equal(existsSync(join(SRC, 'main', 'themeChoice.ts')), false);
    assert.equal(existsSync(join(SRC, 'main', 'useLookThemeChoice.ts')), false);
    for (const file of [...sources(SRC), APP]) {
      assert.doesNotMatch(strip(readFileSync(file, 'utf8')), /themeChoice|useLookThemeChoice/, `${relative(SRC, file)} still reads the theme choice`);
    }
  });

  test('no code names the retired key', () => {
    for (const file of [...sources(SRC), APP]) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /@luvani\/look-theme\//, `${relative(SRC, file)} names @luvani/look-theme`);
    }
  });

  test('the root provides no theme, and the appearance carries none', () => {
    assert.doesNotMatch(strip(readFileSync(APP, 'utf8')), /\bThemeScope\b/);
    const appearance = strip(readFileSync(join(SRC, 'main', 'bTheme.tsx'), 'utf8'));
    assert.doesNotMatch(appearance, /\bThemeScope\b|\bsetTheme\b|\bLookTheme\b/);
  });

  test('Settings offers no theme row or sheet', () => {
    for (const name of ['SettingsScreen.tsx', 'DisplayPreferences.tsx', 'displayModel.ts', 'sections.ts']) {
      const source = strip(readFileSync(join(SRC, 'settings', name), 'utf8'));
      assert.doesNotMatch(source, /\bTHEME_(ROW|SUB|OPTIONS)\b|\bThemePreferences\b|\blookThemeLabel\b|\bthemeRowShown\b|sheet === 'theme'/, `settings/${name} still offers the theme`);
    }
  });
});
