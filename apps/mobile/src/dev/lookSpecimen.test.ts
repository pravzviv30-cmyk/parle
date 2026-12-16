/**
 * The preview seam and the look specimen (stage 6 S1; one theme since MF).
 * `?preview=` takes `&mode=light|dark` (the older `&theme=` still names the
 * mode; `&look=` named Citron or Corail and is ignored now), and
 * `?preview=look-specimen` draws Mélange's tokens, the type scale, the buttons
 * and a P1 failure block in light and dark: the founder's check of the errors.
 * Fonts load only with the flag on.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { previewLook } from './previewLook.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the preview seam takes a mode (stage 6 S1; one theme since MF)', () => {
  test('the mode is read, and anything else, the retired look= included, is ignored', () => {
    assert.deepEqual(previewLook('?preview=look-specimen&look=corail&mode=dark'), { mode: 'dark' });
    assert.deepEqual(previewLook('?preview=home&look=citron'), { mode: null });
    assert.deepEqual(previewLook('?preview=home&theme=dark'), { mode: 'dark' }, 'the older theme= no longer names the mode');
    assert.deepEqual(previewLook('?preview=home&mode=light&theme=dark'), { mode: 'light' }, 'mode= does not win over theme=');
    assert.deepEqual(previewLook('?look=rose&mode=dim'), { mode: null });
    assert.deepEqual(previewLook(''), { mode: null });
  });

  test('every preview is scoped to the asked mode, and no preview picks a theme', () => {
    const source = strip(read('./OnboardingPreview.tsx'));
    assert.match(source, /const asked = previewLook\(query\?\.toString\(\) \?\? ''\);/);
    assert.match(source, /theme: asked\.mode,/, 'mode= does not reach the previews that already follow theme=');
    assert.doesNotMatch(source, /\bThemeScope\b|asked\.look/);
  });

  test('the specimen is a dev-only preview key and draws the failure block in light and dark', () => {
    const source = strip(read('./OnboardingPreview.tsx'));
    assert.match(source, /'look-specimen'/);
    assert.match(source, /screen === 'look-specimen' \? <LookSpecimen /);
    const specimen = strip(read('./LookSpecimen.tsx'));
    assert.match(specimen, /<FailureBlock mode="light" \/>/);
    assert.match(specimen, /<FailureBlock mode="dark" \/>/);
    for (const part of ['PAIRS', 'TypeScale', 'Buttons']) assert.match(specimen, new RegExp(`\\b${part}\\b`), `the specimen has no ${part}`);
    assert.match(strip(read('../../App.tsx')), /__DEV__ && process\.env\.EXPO_PUBLIC_LUVANI_SCREEN_PREVIEW === '1' \? <OnboardingPreview \/>/, 'the preview is no longer dev-only');
  });
});

describe('the new fonts load only with the flag on (stage 6 S1, audit M1)', () => {
  test('a text style carries its weight in the face name and sets no fontWeight, as Outfit does', () => {
    assert.doesNotMatch(strip(read('./LookSpecimen.tsx')), /fontWeight/, 'a weight beside a named face can draw a fake bold or fall back to the system font');
    assert.doesNotMatch(strip(read('../look/tokens.ts')), /\bweight:/, 'the type scale carries a weight for text styles to set');
  });

  const FILES = ['Gabarito-Medium', 'Gabarito-Bold', 'Gabarito-ExtraBold'];

  test('App.tsx asks for them behind the literal flag, so a flag-off bundle drops them', () => {
    const app = strip(read('../../App.tsx'));
    const fonts = app.slice(app.indexOf('useFonts({'), app.indexOf('});', app.indexOf('useFonts({')));
    assert.match(fonts, /'Outfit-Regular': require\('\.\/assets\/fonts\/Outfit-Regular\.ttf'\)/, 'Bright Luvani lost its font');
    const gate = fonts.indexOf("...(process.env.EXPO_PUBLIC_LUVANI_REDESIGN === '1' ? {");
    assert.ok(gate > 0, 'the new fonts are not behind the literal flag');
    for (const name of FILES) {
      const at = fonts.indexOf(`'${name}': require('./assets/fonts/${name}.ttf')`);
      assert.ok(at > gate, `${name} is not loaded behind the flag`);
    }
  });

  test('each font file and its licence is in the repo', () => {
    for (const name of FILES) assert.ok(existsSync(new URL(`../../assets/fonts/${name}.ttf`, import.meta.url)), `${name}.ttf is missing`);
    for (const licence of ['OFL-Gabarito.txt']) {
      assert.match(read(`../../assets/fonts/${licence}`), /SIL OPEN FONT LICENSE/i, `${licence} is not the OFL`);
    }
  });
});
