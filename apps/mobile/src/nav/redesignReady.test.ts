/**
 * The redesign's ready list (stage 6 S1; audit H1 and H2). Citron and Corail
 * draw only where the build flag is on and the route or surface is listed.
 * Tested like darkReady.test.ts: source read as text, no renderer.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { REDESIGN_READY, REDESIGN_ON, SURFACES, lookFor } from './redesignReady.ts';
import { ALWAYS_LIGHT, routeMode } from './darkReady.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const ROUTES = [...read('./RootNavigator.tsx').matchAll(/<(?:Tab|Stack)\.Screen name="(\w+)"/g)].map((m) => m[1]!);
const NAMES = [...ROUTES, ...Object.keys(SURFACES)];
const EVERYTHING: ReadonlySet<string> = new Set(NAMES);

describe('the redesign ready list (stage 6 S1)', () => {
  test('it starts empty, and imports nothing', () => {
    assert.deepEqual([...REDESIGN_READY], []);
    assert.doesNotMatch(strip(read('./redesignReady.ts')), /^\s*import\s/m, 'redesignReady.ts imports something');
  });

  test('it names the surfaces that are not routes (audit H2)', () => {
    assert.deepEqual(Object.keys(SURFACES).sort(), [
      'AuthFlow', 'CelebrationToast', 'CelebrationTakeover', 'ConvoGate', 'LessonGate', 'Launch', 'NavigatorLoading', 'Onboarding', 'StartupFailed',
    ].sort());
    for (const name of Object.keys(SURFACES)) {
      assert.ok(!ROUTES.includes(name), `${name} is a route name too, so the list cannot tell them apart`);
      assert.match(SURFACES[name as keyof typeof SURFACES], /\.tsx:\d/, `${name} does not say where it is drawn`);
    }
  });

  test('a listed name is a route or a named surface', () => {
    assert.ok(ROUTES.length >= 40, `only ${ROUTES.length} routes were read`);
    for (const name of REDESIGN_READY) assert.ok(NAMES.includes(name), `REDESIGN_READY names ${name}, which is no route or surface`);
  });

  test('with the flag off, every route and surface draws Bright Luvani, even when all are listed', () => {
    for (const name of NAMES) {
      assert.equal(lookFor(name, false, EVERYTHING), 'bright', `${name} drew the new look with the flag off`);
      assert.equal(lookFor(name, false), 'bright');
    }
    assert.equal(lookFor(undefined, true, EVERYTHING), 'bright', 'no route yet drew the new look');
  });

  test('with the flag on, only listed names draw the new look', () => {
    const ready = new Set(['Home', 'Onboarding']);
    for (const name of NAMES) {
      assert.equal(lookFor(name, true, ready), ready.has(name) ? 'new' : 'bright', name);
      assert.equal(lookFor(name, true), 'bright', `${name} drew new from the empty shipped list`);
    }
  });

  test('ALWAYS_LIGHT still wins: a listed first scene draws new, in light, on a dark device', () => {
    for (const route of ALWAYS_LIGHT) {
      assert.equal(lookFor(route, true, EVERYTHING), 'new');
      assert.equal(routeMode(route, 'dark', EVERYTHING), 'light', `${route} followed a dark device`);
    }
  });

  test('the flag is read as a literal Expo inlines, and is off unless exactly "1"', () => {
    assert.match(strip(read('./redesignReady.ts')), /export const REDESIGN_ON: boolean = process\.env\.EXPO_PUBLIC_LUVANI_REDESIGN === '1';/);
    if (process.env.EXPO_PUBLIC_LUVANI_REDESIGN !== '1') assert.equal(REDESIGN_ON, false);
  });
});

describe('the look is picked per route by the navigator (stage 6 S1)', () => {
  test('RouteTheme scopes each route to its look, keeping the light pin', () => {
    const theme = strip(read('./RouteTheme.tsx'));
    assert.match(theme, /<LookScope look=\{lookFor\(route\)\}>\{pinnedLight\(route\) \? <PinLight>\{children\}<\/PinLight> : <>\{children\}<\/>\}<\/LookScope>/);
    assert.match(theme, /lookFor\(route\) === 'new' \? lookColours\[theme\]\[routeMode\(route, mode\)\]\.ground : b\[routeMode\(route, mode\)\]\.ground/);
  });

  test('the container theme follows the focused route\'s look and mode', () => {
    const wrapper = strip(read('../main/MainNavigationTheme.tsx'));
    assert.match(wrapper, /const drawn = routeMode\(route, mode\);/);
    assert.match(wrapper, /<StatusBar style=\{b\[drawn\]\.statusBar\} \/>/);
    assert.match(wrapper, /children\(lookFor\(route\) === 'new' \? lookNavThemes\[theme\]\[drawn\] : navThemes\[drawn\]\)/);
  });
});
