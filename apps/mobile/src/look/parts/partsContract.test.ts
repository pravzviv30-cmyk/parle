/**
 * The source contracts for Citron and Corail's shared parts (stage 6, S2; plan
 * "Source contracts for every rebuilt view", audit M3). Per-file greps cannot
 * count buttons or measure targets, so the rules live in the parts and these
 * tests hold the parts and the views to them:
 * - one filled button: the page frame (or a sheet) takes one `primary`, and a
 *   view may not import the filled button or a raw Pressable (P4, P1, R5);
 * - sizes pinned inside the parts, which take no style from outside (R6);
 * - no spinner under look/ (P5, R12); no old Bright Luvani part under look/;
 * - Reduce Motion: every moving part has a still path (R15, audit L4);
 * - icon-only controls carry a label (R4);
 * - the header's back is a plain chevron with no parent's name (P6);
 * - ConfirmSheet keeps the app's weights: cancel filled, confirm quiet;
 * - the room has its own dark scope and status bar (audit L1).
 * The view rules are checked against every file under look/ outside parts/
 * and cloud/, so the first S3 view to break one fails here.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { partMotion, TOAST_ABOVE_FOOTER, TOAST_HOLD_MS, type MovingPart } from './partModel.ts';

const PARTS = fileURLToPath(new URL('.', import.meta.url));
const LOOK = join(PARTS, '..');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const part = (name: string) => strip(readFileSync(join(PARTS, name), 'utf8'));

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...sources(full));
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

function specifiers(source: string): string[] {
  return [...strip(source).matchAll(/(?:import|export)\s[^'"]*?from\s*(['"])([^'"]+)\1|import\s*(['"])([^'"]+)\3|require\(\s*(['"])([^'"]+)\5\s*\)/g)]
    .map((m) => m[2] ?? m[4] ?? m[6]!);
}

/** Each part file and what it exports. */
const PART_FILES: Readonly<Record<string, readonly string[]>> = {
  'Buttons.tsx': ['FilledButton', 'QuietButton', 'LinkButton', 'IconButton'],
  'Field.tsx': ['Field'],
  'Option.tsx': ['Option'],
  'ListRow.tsx': ['ListRow'],
  'Card.tsx': ['Card', 'LeadCard'],
  'Note.tsx': ['Note'],
  'Bar.tsx': ['Bar'],
  'Skeleton.tsx': ['Skeleton'],
  'Toast.tsx': ['Toast'],
  'Sheet.tsx': ['Sheet'],
  'ConfirmSheet.tsx': ['ConfirmSheet'],
  'Header.tsx': ['ScreenHeader'],
  'TabBar.tsx': ['TabBar'],
  'Page.tsx': ['Page'],
  'RoomScope.tsx': ['RoomScope'],
};

describe('the parts exist where the views will look for them', () => {
  test('every part file exports its parts', () => {
    for (const [file, names] of Object.entries(PART_FILES)) {
      assert.ok(existsSync(join(PARTS, file)), `look/parts/${file} is missing`);
      const source = part(file);
      for (const name of names) assert.match(source, new RegExp(`export function ${name}\\b`), `${file} does not export ${name}`);
    }
  });
});

describe('sizes live in the parts (R6)', () => {
  test('each control takes its height from the shared tokens', () => {
    const pins: ReadonlyArray<readonly [string, string]> = [
      ['Buttons.tsx', 'lookHeights.filled'], ['Buttons.tsx', 'lookHeights.quiet'], ['Buttons.tsx', 'lookHeights.target'],
      ['Field.tsx', 'lookHeights.field'], ['Option.tsx', 'lookHeights.option'], ['ListRow.tsx', 'lookHeights.row'],
      ['TabBar.tsx', 'lookHeights.tab'], ['Header.tsx', 'lookHeights.target'],
    ];
    for (const [file, token] of pins) assert.ok(part(file).includes(token), `${file} does not use ${token}`);
  });

  test('no part takes a style from outside, so a view cannot shrink a target', () => {
    for (const file of Object.keys(PART_FILES)) {
      const source = part(file);
      assert.doesNotMatch(source, /\bstyle\??\s*:\s*StyleProp|\bStyleProp</, `${file} accepts a style prop`);
      assert.doesNotMatch(source, /\{\s*\.\.\.(rest|props|others)\s*\}/, `${file} spreads its props onto a view, so a style can slip through`);
    }
  });

  test('cards take their radius per theme; the tab bar its label size and icon size', () => {
    const card = part('Card.tsx');
    assert.ok(card.includes('lookRadii.card[theme]'), 'Card does not take the theme\'s card radius');
    assert.ok(card.includes('lookRadii.lead[theme]'), 'LeadCard does not take the theme\'s lead radius');
    const tabs = part('TabBar.tsx');
    assert.ok(tabs.includes('lookType.text.tab'), 'tab labels are not 11');
    assert.ok(tabs.includes('lookLines.tabIcon'), 'tab icons are not 30');
  });
});

describe('one filled button per page (P4, P1, R5)', () => {
  test('only the page frame, the sheet, ConfirmSheet and the lead card draw the filled button', () => {
    const allowed = new Set(['Buttons.tsx', 'Page.tsx', 'Sheet.tsx', 'ConfirmSheet.tsx', 'Card.tsx']);
    for (const file of sources(LOOK)) {
      const rel = relative(LOOK, file);
      if (allowed.has(rel.replace(/^parts\//, '')) && rel.startsWith('parts/')) continue;
      assert.doesNotMatch(strip(readFileSync(file, 'utf8')), /\bFilledButton\b/, `look/${rel} draws a filled button; pass the page a primary instead`);
    }
  });

  test('the page and the sheet take one primary; the lead card places the page\'s, never its own', () => {
    assert.match(part('Page.tsx'), /\bprimary\?: PrimaryAction;/);
    assert.match(part('Sheet.tsx'), /\bprimary\?: PrimaryAction;/);
    const card = part('Card.tsx');
    assert.doesNotMatch(card, /\bprimary\??\s*:\s*PrimaryAction/, 'LeadCard takes an action of its own, so a page could hold two');
    assert.match(card, /usePagePrimary\(\)/, 'LeadCard does not read the page\'s primary');
  });

  test('ConfirmSheet keeps the weights: cancel filled, confirm quiet (layout.tsx ConfirmSheet)', () => {
    const sheet = part('ConfirmSheet.tsx');
    assert.match(sheet, /<FilledButton[^>]*label=\{cancelLabel\}/, 'cancel is not the filled button');
    assert.doesNotMatch(sheet, /<FilledButton[^>]*label=\{confirmLabel\}/, 'confirm is filled');
    assert.match(sheet, /<LinkButton[^>]*danger/, 'the irreversible confirm is not the danger link (.lnk.dng)');
  });
});

describe('views use the parts, never their own controls or old parts', () => {
  const views = () => sources(LOOK).filter((file) => !/\/look\/(parts|cloud|marks)\//.test(file) && !/\/look\/[^/]+\.ts$/.test(file));

  test('no file under look/ imports a spinner or an old Bright Luvani part (P5, R12)', () => {
    for (const file of sources(LOOK)) {
      const source = strip(readFileSync(file, 'utf8'));
      assert.doesNotMatch(source, /\bActivityIndicator\b/, `${relative(LOOK, file)} uses a spinner; loading is blocks (P5)`);
      for (const specifier of specifiers(source)) {
        assert.doesNotMatch(specifier, /(^|\/)(components|layout|theme)(\.tsx?)?$/, `${relative(LOOK, file)} imports the old part ${specifier}`);
      }
    }
  });

  test('a view draws no raw Pressable, Touchable or Press', () => {
    for (const file of views()) {
      const source = strip(readFileSync(file, 'utf8'));
      assert.doesNotMatch(source, /\b(Pressable|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback|Press)\b/, `look/${relative(LOOK, file)} draws its own control; use a part`);
    }
  });
});

describe('icon-only controls carry a label (R4)', () => {
  test('decorative drawings hide with aria-hidden, which every platform reads; the iOS and Android props reach the web DOM', () => {
    for (const file of sources(LOOK)) {
      assert.doesNotMatch(strip(readFileSync(file, 'utf8')), /accessibilityElementsHidden|importantForAccessibility/, `look/${relative(LOOK, file)} hides with platform props, which React warns about on web; use aria-hidden`);
    }
  });

  test('IconButton requires a label and gives it to the screen reader', () => {
    const buttons = part('Buttons.tsx');
    assert.match(buttons, /function IconButton\(\{[^}]*\blabel\b[^}]*\}: \{[^}]*\blabel: string;/, 'IconButton\'s label is optional');
    assert.match(buttons, /accessibilityLabel=\{label\}/);
  });

  test('the header\'s back is a plain chevron named "Back", with no parent\'s name (P6)', () => {
    const header = part('Header.tsx');
    assert.doesNotMatch(header, /backLabel|parentName|backTo/, 'the header can name the parent');
    assert.match(header, /<IconButton[^>]*label="Back"/);
  });
});

describe('every moving part has a still path (R15, audit L4)', () => {
  test('with Reduce Motion nothing travels, springs or takes time', () => {
    for (const p of ['toast', 'sheet', 'tab'] as const satisfies readonly MovingPart[]) {
      assert.deepEqual(partMotion(p, true), { durationMs: 0, travel: 0, spring: false }, `${p} still moves with Reduce Motion`);
      const moving = partMotion(p, false);
      assert.ok(moving.durationMs > 0, `${p} has no motion to reduce`);
    }
  });

  test('the toast still leaves by itself, above a pinned footer', () => {
    assert.ok(TOAST_HOLD_MS >= 2000 && TOAST_HOLD_MS <= 4000, 'the hold is too short to read or long enough to cover');
    assert.equal(TOAST_ABOVE_FOOTER, 176);
    const toast = part('Toast.tsx');
    assert.match(toast, /TOAST_HOLD_MS/);
    assert.match(toast, /TOAST_ABOVE_FOOTER/);
  });

  test('the toast, the sheet and the tab bar read Reduce Motion and take their motion from the model', () => {
    for (const [file, name] of [['Toast.tsx', 'toast'], ['Sheet.tsx', 'sheet'], ['TabBar.tsx', 'tab']] as const) {
      const source = part(file);
      assert.match(source, /useReduceMotion\(/, `${file} never reads Reduce Motion`);
      assert.match(source, new RegExp(`partMotion\\('${name}', `), `${file} does not take its motion from partMotion`);
    }
  });
});

describe('the room has its own dark scope and status bar (audit L1)', () => {
  test('RoomScope pins dark and sets a light status bar for its subtree', () => {
    const room = part('RoomScope.tsx');
    assert.match(room, /<ModeScope mode="dark">/);
    assert.match(room, /<StatusBar[^>]*style="light"/);
  });
});
