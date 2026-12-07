/**
 * Citron or Corail, stored on the device (stage 6 S1, audit H2). The appearance
 * mode is per account and read after sign-in (MainAppearance.tsx), which is too
 * late for the launch, onboarding and takeovers, so the theme is a device key
 * read at the app root. Its Settings row shows only with the redesign flag on.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { LOOK_THEME_KEY, createThemeChoice, defaultLookTheme, parseLookTheme } from './themeChoice.ts';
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

  test('the store is read only with the flag on, through the choice below', () => {
    const source = strip(read('./useLookThemeChoice.ts'));
    assert.match(source, /if \(!enabled\) return;/, 'the theme store is read with the flag off');
    assert.match(source, /createThemeChoice\(AsyncStorage, FALLBACK, setState\)/);
    assert.match(source, /\.load\(\(\) => live\)/, 'the read can land after the app root has gone');
    assert.doesNotMatch(source, /AsyncStorage\.(getItem|setItem)/, 'the hook reads or writes around the choice');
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

/** A promise settled by hand, so a test can order the read and the choice. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const settle = () => new Promise((done) => setImmediate(done));

/** A device store whose read and writes finish only when the test says. */
function fakeStore(read: Promise<string | null>) {
  const started: string[] = [];
  const pending: Array<ReturnType<typeof deferred<void>>> = [];
  return {
    started,
    pending,
    getItem(key: string) { assert.equal(key, LOOK_THEME_KEY); return read; },
    setItem(key: string, value: string) {
      assert.equal(key, LOOK_THEME_KEY);
      started.push(value);
      const write = deferred<void>();
      pending.push(write);
      return write.promise;
    },
  };
}

describe('the stored theme and a choice made at the same time (stage 6 S1)', () => {
  test('a choice made before the stored theme arrives wins over it', async () => {
    const read = deferred<string | null>();
    const applied: string[] = [];
    const choice = createThemeChoice(fakeStore(read.promise), 'citron', (theme) => applied.push(theme));
    const loading = choice.load();
    choice.choose('corail');
    read.resolve('citron');
    await loading;
    assert.deepEqual(applied, ['corail'], 'the stored theme overwrote the choice made while it was read');
  });

  test('with no choice, the stored theme is applied, or the default when none is stored', async () => {
    const applied: string[] = [];
    await createThemeChoice(fakeStore(Promise.resolve('corail')), 'citron', (theme) => applied.push(theme)).load();
    await createThemeChoice(fakeStore(Promise.resolve(null)), 'citron', (theme) => applied.push(theme)).load();
    assert.deepEqual(applied, ['corail', 'citron']);
  });

  test('a read that lands after the app root has gone applies nothing', async () => {
    const read = deferred<string | null>();
    const applied: string[] = [];
    let live = true;
    const loading = createThemeChoice(fakeStore(read.promise), 'citron', (theme) => applied.push(theme)).load(() => live);
    live = false;
    read.resolve('corail');
    await loading;
    assert.deepEqual(applied, []);
  });

  test('a failed read keeps the default and throws nothing', async () => {
    const applied: string[] = [];
    await createThemeChoice(fakeStore(Promise.reject(new Error('disk'))), 'citron', (theme) => applied.push(theme)).load();
    assert.deepEqual(applied, []);
  });

  test('writes run one after another, the last choice last, and a failed write does not stop the next', async () => {
    const store = fakeStore(Promise.resolve(null));
    const choice = createThemeChoice(store, 'citron', () => {});
    choice.choose('corail');
    const last = choice.choose('citron');
    await settle();
    assert.deepEqual(store.started, ['corail'], 'the second write started before the first finished');
    store.pending[0]!.reject(new Error('disk'));
    await settle();
    assert.deepEqual(store.started, ['corail', 'citron']);
    store.pending[1]!.resolve();
    await last;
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
