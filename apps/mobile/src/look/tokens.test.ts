/**
 * Citron and Corail, the redesign's two themes (stage 6, S1). The raw values
 * live in palette.ts; look/tokens.ts names them. These tests port
 * handoffs/redesign-2026-12/stage5/contrast.py and pin every pair it measures,
 * to two decimals, so a value that drifts fails here before it reaches a screen.
 *
 * Dark had no error colour on the boards; the founder's S1 check adds Citron
 * #FF9EB0 and Corail #FF8FA3. "On ink" is white in light and the ground in
 * dark, because white on the dark ink measures 1.06 and 1.12. `.tl.b` (white on
 * the second accent) failed in three sets and is dropped.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { contrast } from '../testing/contrast.ts';
import { LOOK_THEMES, lookColours, roomColours, lookType, lookFonts, lookRadii, lookHeights, lookLines, type LookColours } from './tokens.ts';

const LOOK = fileURLToPath(new URL('.', import.meta.url));
const SETS = ['Citron light', 'Corail light', 'Citron dark', 'Corail dark'] as const;
const set = (name: typeof SETS[number]): LookColours => {
  const [theme, mode] = name.toLowerCase().split(' ') as ['citron' | 'corail', 'light' | 'dark'];
  return lookColours[theme][mode];
};

type Key = keyof LookColours;
/** contrast.py's pairs: label, foreground, background, the floor, and the measured ratio per set. */
const PAIRS: ReadonlyArray<readonly [string, Key, Key, number, Readonly<Record<typeof SETS[number], number>>]> = [
  ['ink on ground', 'ink', 'ground', 4.5, { 'Citron light': 15.38, 'Corail light': 14.53, 'Citron dark': 17.06, 'Corail dark': 16.28 }],
  ['ink on surface', 'ink', 'surface', 4.5, { 'Citron light': 16.73, 'Corail light': 16.72, 'Citron dark': 14.71, 'Corail dark': 14.16 }],
  ['ink on quiet tint', 'ink', 'quiet', 4.5, { 'Citron light': 13.76, 'Corail light': 12.23, 'Citron dark': 12.40, 'Corail dark': 11.67 }],
  ['muted on ground', 'muted', 'ground', 4.5, { 'Citron light': 6.53, 'Corail light': 6.43, 'Citron dark': 8.90, 'Corail dark': 9.29 }],
  ['muted on surface', 'muted', 'surface', 4.5, { 'Citron light': 7.11, 'Corail light': 7.40, 'Citron dark': 7.67, 'Corail dark': 8.08 }],
  ['muted on quiet tint', 'muted', 'quiet', 4.5, { 'Citron light': 5.85, 'Corail light': 5.41, 'Citron dark': 6.47, 'Corail dark': 6.66 }],
  ['text on the action', 'onAction', 'action', 4.5, { 'Citron light': 6.74, 'Corail light': 4.55, 'Citron dark': 11.48, 'Corail dark': 6.63 }],
  ['action on ground', 'action', 'ground', 3.0, { 'Citron light': 6.20, 'Corail light': 3.19, 'Citron dark': 12.45, 'Corail dark': 6.63 }],
  ['action on surface', 'action', 'surface', 3.0, { 'Citron light': 6.74, 'Corail light': 3.67, 'Citron dark': 10.73, 'Corail dark': 5.77 }],
  ['ink on sun', 'inkOnAccent', 'sun', 4.5, { 'Citron light': 11.48, 'Corail light': 10.88, 'Citron dark': 11.48, 'Corail dark': 10.88 }],
  ['ink on second accent', 'inkOnAccent', 'second', 4.5, { 'Citron light': 5.90, 'Corail light': 3.46, 'Citron dark': 6.52, 'Corail dark': 6.23 }],
  ['error on ground', 'error', 'ground', 4.5, { 'Citron light': 6.01, 'Corail light': 6.31, 'Citron dark': 9.30, 'Corail dark': 8.42 }],
  ['error on surface', 'error', 'surface', 4.5, { 'Citron light': 6.54, 'Corail light': 7.26, 'Citron dark': 8.02, 'Corail dark': 7.33 }],
  ['error on quiet tint', 'error', 'quiet', 4.5, { 'Citron light': 5.38, 'Corail light': 5.31, 'Citron dark': 6.76, 'Corail dark': 6.04 }],
  ['light text on the ink toast', 'surface', 'ink', 4.5, { 'Citron light': 16.73, 'Corail light': 16.72, 'Citron dark': 14.71, 'Corail dark': 14.16 }],
  ['on ink on ink', 'onInk', 'ink', 4.5, { 'Citron light': 16.73, 'Corail light': 16.72, 'Citron dark': 17.06, 'Corail dark': 16.28 }],
  ['on ink-on-accent on ink-on-accent', 'onInkOnAccent', 'inkOnAccent', 4.5, { 'Citron light': 16.73, 'Corail light': 16.72, 'Citron dark': 16.73, 'Corail dark': 16.72 }],
];

const round = (n: number) => Math.round(n * 100) / 100;

/** The pairs that draw a shape, not words, held to 3 (R10). Every other pair is text and needs 4.5. */
const SHAPES = new Set(['action on ground', 'action on surface']);
/** Corail's second accent carries no text: its "today" is the sun (stage5/tokens.md:33), so its pair is an icon's, held to 3. */
const ICON_ONLY: Readonly<Record<string, ReadonlyArray<typeof SETS[number]>>> = { 'ink on second accent': ['Corail light', 'Corail dark'] };

describe('Citron and Corail contrast, pinned (stage 6 S1, R10)', () => {
  test('every pair contrast.py measures holds its measured ratio exactly, and clears its floor', () => {
    for (const name of SETS) {
      const c = set(name);
      for (const [label, fg, bg, floor, measured] of PAIRS) {
        const ratio = round(contrast(c[fg], c[bg]));
        assert.equal(ratio, measured[name], `${name}: ${label} measures ${ratio}, pinned ${measured[name]}`);
        const need = ICON_ONLY[label]?.includes(name) ? 3 : floor;
        assert.ok(ratio >= need, `${name}: ${label} is ${ratio}, under ${need}`);
      }
    }
  });

  test('text pairs are held to 4.5 and shapes to 3 (R10)', () => {
    for (const [label, , , floor] of PAIRS) {
      assert.equal(floor, SHAPES.has(label) ? 3 : 4.5, `${label} is text held to ${floor}, or a shape held to more than 3`);
    }
  });

  test("Corail light's label on its coral passes by a hair, 4.55, and may not drift", () => {
    const c = lookColours.corail.light;
    assert.equal(c.action, '#F04A2A');
    assert.equal(c.onAction, '#2B1436');
    assert.equal(round(contrast(c.onAction, c.action)), 4.55);
  });

  test('the dark errors are the founder-checked pinks, and the light reds stay', () => {
    assert.equal(lookColours.citron.dark.error, '#FF9EB0');
    assert.equal(lookColours.corail.dark.error, '#FF8FA3');
    assert.equal(lookColours.citron.light.error, '#B3261E');
    assert.equal(lookColours.corail.light.error, '#A81C3A');
  });

  test('on ink is white in light and the ground in dark', () => {
    for (const theme of LOOK_THEMES) {
      assert.equal(lookColours[theme].light.onInk, '#FFFFFF');
      assert.equal(lookColours[theme].dark.onInk, lookColours[theme].dark.ground);
    }
  });

  test('the room is dark in both themes, with the dark set', () => {
    for (const theme of LOOK_THEMES) assert.deepEqual(roomColours(theme), lookColours[theme].dark);
  });

  test('each set has the same names, and every value is a six-digit hex or transparent', () => {
    const names = Object.keys(lookColours.citron.light).sort();
    assert.equal(names.length, 17, `expected the 15 board colours plus on ink and on ink-on-accent, got ${names.join(', ')}`);
    for (const name of SETS) {
      assert.deepEqual(Object.keys(set(name)).sort(), names, `${name} names differ`);
      for (const [key, value] of Object.entries(set(name))) {
        assert.match(value, /^(#[0-9A-F]{6}|transparent)$/, `${name}.${key} is ${value}`);
      }
    }
  });

  test('.tl.b, white on the second accent, has no token', () => {
    for (const name of SETS) {
      for (const [key, value] of Object.entries(set(name))) {
        if (key === 'second') continue;
        if (value !== '#FFFFFF') continue;
        assert.notEqual(key, 'onSecond', `${name} carries ${key}`);
      }
      assert.equal('onSecond' in set(name), false);
    }
  });
});

describe('the shared set is one set for both themes (R11)', () => {
  test('type, radii, heights and lines match tokens.md', () => {
    // No weight: the face's name carries it (BricolageGrotesque-ExtraBold, Baloo2-ExtraBold), as Outfit's does.
    assert.deepEqual(lookType.display, { wordmark: 68, title1: 44, title2: 34, title3: 24, lineHeight: 1.12 });
    assert.deepEqual(lookType.text, { large: 18, body: 16, small: 14, bodyLineHeight: 1.4, caps: 13, capsTracking: 0.08, tab: 11 });
    assert.deepEqual(lookType.lineHeights, { tile: 1.35, row: 1.4, french: 1.18 });
    assert.deepEqual(lookRadii, { card: { citron: 28, corail: 30 }, lead: { citron: 40, corail: 30 }, pill: 999, field: 18, option: 20, note: 18, tile: 14, tileCard: 20, skeleton: 12, sheet: 32, grabber: 3 });
    assert.deepEqual(lookHeights, { filled: 58, quiet: 52, target: 44, field: 56, option: 60, row: 60, mic: 84, tab: 52, tile: 64 });
    assert.deepEqual(lookLines, { icon: 4, tabIcon: 30, frame: 7, field: 2, error: 2 });
  });

  test('each theme has its two fonts, its bold weight and its tracking', () => {
    assert.deepEqual(lookFonts.citron, { display: 'BricolageGrotesque-ExtraBold', text: 'Figtree-Regular', textBold: 'Figtree-SemiBold', textStrong: 'Figtree-Bold', bold: '600', tracking: -0.02 });
    assert.deepEqual(lookFonts.corail, { display: 'Baloo2-ExtraBold', text: 'Nunito-Regular', textBold: 'Nunito-Bold', textStrong: 'Nunito-Bold', bold: '700', tracking: 0 });
  });
});

/** Every source file under look/, tests aside. */
function lookFiles(dir = LOOK): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...lookFiles(full));
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

describe('look/ holds no raw colour (H3)', () => {
  test('no hex under look/; the values live in palette.ts', () => {
    const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const files = lookFiles();
    assert.ok(files.some((f) => f.endsWith('tokens.ts')), 'look/tokens.ts is missing');
    for (const file of files) {
      const hexes = strip(readFileSync(file, 'utf8')).match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
      assert.deepEqual(hexes, [], `${file} writes raw hex: ${hexes.join(', ')}`);
    }
  });
});
