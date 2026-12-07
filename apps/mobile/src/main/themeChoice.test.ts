/**
 * Citron or Corail, stored on the device (stage 6 S1, audit H2). The appearance
 * mode is per account and read after sign-in (MainAppearance.tsx), which is too
 * late for the launch, onboarding and takeovers, so the theme is a device key
 * read at the app root. Its Settings row shows only with the redesign flag on.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { LOOK_THEME_KEY, defaultLookTheme, parseLookTheme } from './themeChoice.ts';
import { THEME_OPTIONS, lookThemeLabel, themeRowShown } from '../settings/displayModel.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the theme choice is the device\'s (stage 6 S1)', () => {
  test('the key is a device key, never an account key', () => {
    assert.equal(LOOK_THEME_KEY, '@luvani/look-theme/v1');
    assert.doesNotMatch(LOOK_THEME_KEY, /^luvani\.u\./);
    for (const file of ['./themeChoice.ts', './useLookThemeChoice.ts']) {
      assert.doesNotMatch(strip(read(file)), /userKey|setItemInUserScope|storage\/scope/, `${file} reads an account-scoped key`);
    }
  });

  test('a stored value is Citron or Corail; anything else is the default', () => {
    assert.equal(parseLookTheme('citron', 'citron'), 'citron');
    assert.equal(parseLookTheme('corail', 'citron'), 'corail');
    for (const bad of [null, '', 'rose', 'CORAIL', '{"theme":"corail"}']) assert.equal(parseLookTheme(bad, 'citron'), 'citron', String(bad));
    assert.equal(parseLookTheme(null, 'corail'), 'corail');
  });

  test('the default is Citron; a local development build may ask for Corail, nothing else may', () => {
    assert.equal(defaultLookTheme({}), 'citron');
    assert.equal(defaultLookTheme({ EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT: '1', EXPO_PUBLIC_LUVANI_LOOK: 'corail' }), 'corail');
    assert.equal(defaultLookTheme({ EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT: '0', EXPO_PUBLIC_LUVANI_LOOK: 'corail' }), 'citron');
    assert.equal(defaultLookTheme({ EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT: '1', EXPO_PUBLIC_LUVANI_LOOK: 'rose' }), 'citron');
  });

  test('the store is read only with the flag on, and writes are serial', () => {
    const source = strip(read('./useLookThemeChoice.ts'));
    assert.match(source, /if \(!enabled\) return;/, 'the theme store is read with the flag off');
    assert.match(source, /AsyncStorage\.getItem\(LOOK_THEME_KEY\)/);
    assert.match(source, /AsyncStorage\.setItem\(LOOK_THEME_KEY, /);
  });

  test('the app root reads the choice beside the fonts and provides it above every surface', () => {
    const app = strip(read('../../App.tsx'));
    const root = app.slice(app.indexOf('export default function App('));
    assert.match(root, /const lookTheme = useLookThemeChoice\(REDESIGN_ON\);/);
    assert.ok(root.indexOf('useLookThemeChoice(') < root.indexOf('useFonts('), 'the choice is not read beside the fonts');
    assert.ok(root.indexOf('<ThemeScope ') < root.indexOf('<PinLight>'), 'the theme is provided inside the light pin, not above every surface');
    assert.ok(root.indexOf('</ThemeScope>') > root.indexOf('<LaunchScreen'), 'the launch is outside the theme');
  });

  test('the account provider keeps the device theme instead of replacing it', () => {
    const provider = strip(read('./MainAppearance.tsx'));
    assert.match(provider, /const outer = useContext\(Appearance\);/);
    assert.match(provider, /theme: outer\.theme, setTheme: outer\.setTheme, look: outer\.look/);
  });
});

describe('the theme row in Settings shows only with the flag on (stage 6 S1)', () => {
  test('the row and its options', () => {
    assert.equal(themeRowShown(false), false);
    assert.equal(themeRowShown(true), true);
    assert.deepEqual(THEME_OPTIONS.map((option) => [option.value, option.label]), [['citron', 'Citron'], ['corail', 'Corail']]);
    assert.equal(lookThemeLabel('corail'), 'Corail');
  });

  test('Settings draws the row and its sheet behind the flag', () => {
    const settings = strip(read('../settings/SettingsScreen.tsx'));
    assert.match(settings, /\{themeRowShown\(REDESIGN_ON\) && <SettingsRow label=\{THEME_ROW\} value=\{lookThemeLabel\(theme\)\} onPress=\{\(\) => setSheet\('theme'\)\} \/>\}/);
    assert.match(settings, /\{themeRowShown\(REDESIGN_ON\) && <BottomSheet visible=\{sheet === 'theme'\}/);
  });
});
