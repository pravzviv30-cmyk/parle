/**
 * The preview seam and the look specimen (stage 6 S1). `?preview=` takes
 * `&look=citron|corail` and `&mode=light|dark` (the older `&theme=` still
 * names the mode), and `?preview=look-specimen` draws the tokens, the type
 * scale, the buttons and a P1 failure block in dark in both themes: the
 * founder's check of the dark errors. Fonts load only with the flag on.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { previewLook } from './previewLook.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the preview seam takes a look and a mode (stage 6 S1)', () => {
  test('look and mode are read, and anything else is ignored', () => {
    assert.deepEqual(previewLook('?preview=look-specimen&look=corail&mode=dark'), { look: 'corail', mode: 'dark' });
    assert.deepEqual(previewLook('?preview=home&look=citron'), { look: 'citron', mode: null });
    assert.deepEqual(previewLook('?preview=home&theme=dark'), { look: null, mode: 'dark' }, 'the older theme= no longer names the mode');
    assert.deepEqual(previewLook('?preview=home&mode=light&theme=dark'), { look: null, mode: 'light' }, 'mode= does not win over theme=');
    assert.deepEqual(previewLook('?look=rose&mode=dim'), { look: null, mode: null });
    assert.deepEqual(previewLook(''), { look: null, mode: null });
  });

  test('every preview is scoped to the asked look and mode', () => {
    const source = strip(read('./OnboardingPreview.tsx'));
    assert.match(source, /const asked = previewLook\(query\?\.toString\(\) \?\? ''\);/);
    assert.match(source, /theme: asked\.mode,/, 'mode= does not reach the previews that already follow theme=');
    assert.match(source, /<ThemeScope theme=\{look\}/);
  });

  test('the specimen is a dev-only preview key and draws the dark failure block in both themes', () => {
    const source = strip(read('./OnboardingPreview.tsx'));
    assert.match(source, /'look-specimen'/);
    assert.match(source, /screen === 'look-specimen' \? <LookSpecimen /);
    const specimen = strip(read('./LookSpecimen.tsx'));
    assert.match(specimen, /<FailureBlock theme="citron" mode="dark" \/>/);
    assert.match(specimen, /<FailureBlock theme="corail" mode="dark" \/>/);
    for (const part of ['PAIRS', 'TypeScale', 'Buttons']) assert.match(specimen, new RegExp(`\\b${part}\\b`), `the specimen has no ${part}`);
    assert.match(strip(read('../../App.tsx')), /__DEV__ && process\.env\.EXPO_PUBLIC_LUVANI_SCREEN_PREVIEW === '1' \? <OnboardingPreview \/>/, 'the preview is no longer dev-only');
  });
});

describe('the new fonts load only with the flag on (stage 6 S1, audit M1)', () => {
  test('a text style carries its weight in the face name and sets no fontWeight, as Outfit does', () => {
    assert.doesNotMatch(strip(read('./LookSpecimen.tsx')), /fontWeight/, 'a weight beside a named face can draw a fake bold or fall back to the system font');
    assert.doesNotMatch(strip(read('../look/tokens.ts')), /\bweight:/, 'the type scale carries a weight for text styles to set');
  });

  const FILES = ['BricolageGrotesque-ExtraBold', 'Figtree-Regular', 'Figtree-SemiBold', 'Figtree-Bold', 'Baloo2-ExtraBold', 'Nunito-Regular', 'Nunito-Bold'];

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
    for (const licence of ['OFL-BricolageGrotesque.txt', 'OFL-Figtree.txt', 'OFL-Baloo2.txt', 'OFL-Nunito.txt']) {
      assert.match(read(`../../assets/fonts/${licence}`), /SIL OPEN FONT LICENSE/i, `${licence} is not the OFL`);
    }
  });
});
