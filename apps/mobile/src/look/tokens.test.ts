/**
 * Mélange, the redesign's one theme (stage 6 MF, founder 2026-12-16; it
 * replaces Citron and Corail). The raw values live in palette.ts; look/tokens.ts
 * names them. These tests port handoffs/redesign-2026-12/six-directions/palettes.py
 * and pin every pair the parts draw, to two decimals, in light, dark and the
 * room, so a value that drifts fails here before it reaches a screen.
 *
 * Light errors keep Citron's #B3261E; dark is the founder's #FF8A8A (2026-12-16).
 * `quiet` is the boards' pale fill behind words; `line` is their rule colour, for
 * shapes that only decorate. A shape that alone shows a state is outlined in ink.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { contrast } from '../testing/contrast.ts';
import * as tokens from './tokens.ts';
import { lookColours, lookSet, lookShadow, roomColours, lookType, lookFonts, lookRadii, lookHeights, lookLines, type LookColours } from './tokens.ts';

const LOOK = fileURLToPath(new URL('.', import.meta.url));
const SETS = ['light', 'dark', 'room'] as const;
type SetName = typeof SETS[number];
const set = (name: SetName): LookColours => (name === 'room' ? roomColours() : lookColours[name]);

type Key = keyof LookColours;
/** Every pair a part draws: label, foreground, background, and the ratio measured in each set. */
const PAIRS: ReadonlyArray<readonly [string, Key, Key, Readonly<Record<SetName, number>>]> = [
  ['ink on ground', 'ink', 'ground', { light: 17.35, dark: 16.74, room: 17.82 }],
  ['ink on surface', 'ink', 'surface', { light: 18.73, dark: 14.99, room: 15.7 }],
  ['ink on quiet', 'ink', 'quiet', { light: 17.05, dark: 13.01, room: 10.48 }],
  ['muted on ground', 'muted', 'ground', { light: 7.35, dark: 7.88, room: 9.36 }],
  ['muted on surface', 'muted', 'surface', { light: 7.93, dark: 7.05, room: 8.25 }],
  ['muted on quiet', 'muted', 'quiet', { light: 7.22, dark: 6.12, room: 5.5 }],
  ['words on the action', 'onAction', 'action', { light: 18.73, dark: 16.91, room: 17.82 }],
  ['action on ground', 'action', 'ground', { light: 17.35, dark: 16.74, room: 17.82 }],
  ['action on surface', 'action', 'surface', { light: 18.73, dark: 14.99, room: 15.7 }],
  ['ink on sun', 'inkOnAccent', 'sun', { light: 7.85, dark: 7.85, room: 7.85 }],
  ['ink on second', 'inkOnAccent', 'second', { light: 9.08, dark: 9.08, room: 9.08 }],
  ['ink on third', 'inkOnAccent', 'third', { light: 8.54, dark: 8.54, room: 8.54 }],
  ['ink on soft', 'inkOnAccent', 'soft', { light: 12.71, dark: 7.85, room: 7.85 }],
  ['error on ground', 'error', 'ground', { light: 6.05, dark: 8.17, room: 8.51 }],
  ['error on surface', 'error', 'surface', { light: 6.54, dark: 7.32, room: 7.5 }],
  ['error on quiet', 'error', 'quiet', { light: 5.95, dark: 6.35, room: 5 }],
  ['words on the ink toast', 'onInk', 'ink', { light: 18.73, dark: 16.74, room: 17.82 }],
  ['white on the pill in a colour card', 'onInkOnAccent', 'inkOnAccent', { light: 18.73, dark: 18.73, room: 18.73 }],
  ['the mark on the action', 'speakMark', 'action', { light: 18.73, dark: 16.91, room: 17.82 }],
  ['icon line on ground', 'iconLine', 'ground', { light: 17.35, dark: 16.74, room: 17.82 }],
  ['icon line on surface', 'iconLine', 'surface', { light: 18.73, dark: 14.99, room: 15.7 }],
];

/** The pairs that draw a shape, not words, held to 3 (R10). Every other pair is text and needs 4.5. */
const SHAPES = new Set(['action on ground', 'action on surface', 'the mark on the action', 'icon line on ground', 'icon line on surface']);

const round = (n: number) => Math.round(n * 100) / 100;

describe('Mélange contrast, pinned (stage 6 MF, R10)', () => {
  test('every pair holds its measured ratio exactly in light, dark and the room, and clears its floor', () => {
    for (const name of SETS) {
      const c = set(name);
      for (const [label, fg, bg, measured] of PAIRS) {
        const ratio = round(contrast(c[fg], c[bg]));
        assert.equal(ratio, measured[name], `${name}: ${label} measures ${ratio}, pinned ${measured[name]}`);
        const floor = SHAPES.has(label) ? 3 : 4.5;
        assert.ok(ratio >= floor, `${name}: ${label} is ${ratio}, under ${floor}`);
      }
    }
  });

  test('line only decorates, and may not fade further than the boards draw it (audit H2)', () => {
    const floors: Record<SetName, { ground: number; surface: number }> = {
      light: { ground: 1.15, surface: 1.25 }, dark: { ground: 1.25, surface: 1.25 }, room: { ground: 1.25, surface: 1.25 },
    };
    for (const name of SETS) {
      const c = set(name);
      assert.ok(contrast(c.line, c.ground) >= floors[name].ground, `${name}: line on ground is ${contrast(c.line, c.ground).toFixed(2)}`);
      assert.ok(contrast(c.line, c.surface) >= floors[name].surface, `${name}: line on surface is ${contrast(c.line, c.surface).toFixed(2)}`);
    }
  });

  test('the values are the boards\' (six-directions/palettes.json, melange)', () => {
    assert.deepEqual(
      [lookColours.light.ground, lookColours.light.surface, lookColours.light.quiet, lookColours.light.line, lookColours.light.ink, lookColours.light.muted],
      ['#F5F6FA', '#FFFFFF', '#F2F4FB', '#E1E4EE', '#121212', '#4B5068'],
    );
    assert.deepEqual(
      [lookColours.dark.ground, lookColours.dark.surface, lookColours.dark.quiet, lookColours.dark.line, lookColours.dark.ink, lookColours.dark.muted],
      ['#121318', '#1C1E27', '#262938', '#2E3140', '#F2F3F8', '#A3A8C0'],
    );
    for (const mode of ['light', 'dark'] as const) {
      const c = lookColours[mode];
      assert.deepEqual([c.sun, c.second, c.third, c.inkOnAccent, c.onInkOnAccent], ['#8EA4F7', '#E49BEA', '#F59A3C', '#121212', '#FFFFFF'], `${mode}: the colour cards keep their ink`);
    }
    assert.equal(lookColours.light.soft, '#C9D3FF', 'light selected is the sky');
    assert.equal(lookColours.dark.soft, '#8EA4F7', 'dark selected is periwinkle');
  });

  test('the one filled pill is ink in light and inverts in dark', () => {
    assert.deepEqual([lookColours.light.action, lookColours.light.onAction], ['#121212', '#FFFFFF']);
    assert.deepEqual([lookColours.dark.action, lookColours.dark.onAction], ['#F2F3F8', '#121212']);
  });

  test('the errors are the founder\'s: Citron\'s red in light, coral red in dark', () => {
    assert.equal(lookColours.light.error, '#B3261E');
    assert.equal(lookColours.dark.error, '#FF8A8A');
  });

  test('on ink is white in light and the ground in dark', () => {
    assert.equal(lookColours.light.onInk, '#FFFFFF');
    assert.equal(lookColours.dark.onInk, lookColours.dark.ground);
  });

  test('the room is the near-black stage in both modes (melange-plan.md, decision 5)', () => {
    const room = roomColours();
    assert.deepEqual([room.ground, room.surface, room.ink, room.muted], ['#0E0E0E', '#1C1C1E', '#F6F6F2', '#B5B5AE']);
    assert.deepEqual(lookSet('light', true), room);
    assert.deepEqual(lookSet('dark', true), room);
    assert.deepEqual(lookSet('light', false), lookColours.light);
    assert.deepEqual(lookSet('dark', false), lookColours.dark);
  });

  test('the card and the tab bar cast the boards\' soft shadow in light, none in dark or the room (founder answer 4)', () => {
    assert.deepEqual(lookShadow('light', false), { card: '0 10px 24px -18px rgba(38,52,120,.35)', tab: '0 -8px 24px -14px rgba(38,52,120,.22)' });
    assert.equal(lookShadow('dark', false), null);
    assert.equal(lookShadow('light', true), null);
    assert.equal(lookShadow('dark', true), null);
  });

  test('each set has the same names, and every value is a six-digit hex', () => {
    const names = Object.keys(lookColours.light).sort();
    assert.equal(names.length, 20, `expected the 17 old names plus line, third and soft, got ${names.join(', ')}`);
    for (const name of SETS) {
      assert.deepEqual(Object.keys(set(name)).sort(), names, `${name} names differ`);
      for (const [key, value] of Object.entries(set(name))) assert.match(value, /^#[0-9A-F]{6}$/, `${name}.${key} is ${value}`);
    }
  });
});

describe('one theme (founder answer 2)', () => {
  test('tokens.ts names no theme, and palette.ts keeps no Citron or Corail', () => {
    assert.equal('LOOK_THEMES' in tokens, false, 'tokens.ts still lists themes');
    const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(strip(readFileSync(new URL('./tokens.ts', import.meta.url), 'utf8')), /LookTheme|citron|corail/i);
    assert.doesNotMatch(strip(readFileSync(new URL('../palette.ts', import.meta.url), 'utf8')), /\b(citron|corail)\w*/i);
  });
});

describe('the shared set (R11)', () => {
  test('type, radii, heights and lines are Mélange\'s', () => {
    assert.deepEqual(lookType.display, { wordmark: 68, title1: 44, title2: 34, title3: 24, lineHeight: 1.12 });
    assert.deepEqual(lookType.text, { large: 18, body: 16, small: 14, bodyLineHeight: 1.4, caps: 13, capsTracking: 0.08, tab: 11 });
    assert.deepEqual(lookType.lineHeights, { tile: 1.35, row: 1.4, french: 1.18 });
    assert.deepEqual(lookRadii, { card: 28, lead: 32, pill: 999, field: 18, note: 18, tile: 14, tileCard: 20, skeleton: 12, sheet: 32, grabber: 3 });
    assert.deepEqual(lookHeights, { filled: 60, quiet: 60, target: 44, field: 58, option: 62, row: 60, mic: 84, tab: 52, tile: 64 });
    assert.deepEqual(lookLines, { icon: 4, tabIcon: 24, frame: 7, field: 2, error: 2, outline: 2 });
  });

  test('Gabarito 500, 700 and 800 are the one family; headlines track -0.03em', () => {
    assert.deepEqual(lookFonts, { display: 'Gabarito-ExtraBold', text: 'Gabarito-Medium', textBold: 'Gabarito-Bold', textStrong: 'Gabarito-ExtraBold', bold: '700', tracking: 0, displayTracking: -0.03 });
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
