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

import { contrast } from '../../testing/contrast.ts';
import { LOOK_THEMES, lookColours } from '../tokens.ts';
import { leadButton, partMotion, TOAST_ABOVE_FOOTER, TOAST_HOLD_MS, type MovingPart } from './partModel.ts';

const PARTS = fileURLToPath(new URL('.', import.meta.url));
const LOOK = join(PARTS, '..');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const part = (name: string) => strip(readFileSync(join(PARTS, name), 'utf8'));
/** One function's source, up to the next top-level function, so a pin cannot be met by a neighbour in the same file. */
function fn(source: string, name: string): string {
  const start = source.search(new RegExp(`^(export )?function ${name}\\b`, 'm'));
  assert.ok(start >= 0, `${name} is missing`);
  const next = source.slice(start + 1).search(/\n(export )?function /);
  return next < 0 ? source.slice(start) : source.slice(start, start + 1 + next);
}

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
  'Tile.tsx': ['Tile'],
  'Chip.tsx': ['Chip', 'Pill'],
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
    const pins: ReadonlyArray<readonly [string, string, string]> = [
      ['Buttons.tsx', 'FilledButton', 'lookHeights.filled'], ['Buttons.tsx', 'QuietButton', 'lookHeights.quiet'],
      ['Buttons.tsx', 'LinkButton', 'lookHeights.target'], ['Buttons.tsx', 'IconButton', 'lookHeights.target'],
      ['Field.tsx', 'Field', 'lookHeights.field'], ['Option.tsx', 'Option', 'lookHeights.option'], ['ListRow.tsx', 'ListRow', 'lookHeights.row'],
      ['TabBar.tsx', 'Tab', 'lookHeights.tab'], ['Header.tsx', 'ScreenHeader', 'lookHeights.target'],
      ['Tile.tsx', 'Tile', 'lookHeights.tile'], ['Chip.tsx', 'Chip', 'lookHeights.target'],
    ];
    for (const [file, name, token] of pins) assert.ok(fn(part(file), name).includes(token), `${name} does not use ${token}`);
  });

  test('the bar keeps its 8 in a column: it does not flex, so a page cannot collapse or stretch it', () => {
    assert.doesNotMatch(part('Bar.tsx'), /\bflex:\s*1\b/);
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
    assert.match(fn(card, 'Card'), /<Tap\b/, 'a card that opens something does not press through Tap (S3)');
    assert.match(fn(card, 'Card'), /c\.sun\b/, 'Card has no sun card (theme.css .card.sun, S3)');
    assert.ok(part('Tile.tsx').includes('lookRadii.tileCard'), 'Tile does not take the tile radius (theme.css .tile 20)');
    assert.match(fn(part('Chip.tsx'), 'Chip'), /c\.sun\b/, 'Chip has no sun chip (the board\'s phrases as sun chips, S3)');
    // A chip on a sun card takes the surface, so its words are the surface's ink: ink on accent there is dark on dark in dark mode.
    assert.match(fn(part('Chip.tsx'), 'Chip'), /color: sun \? c\.inkOnAccent : c\.ink/, 'a chip on a sun card does not write in the surface\'s ink');
    assert.match(fn(part('Field.tsx'), 'Field'), /maxLength=\{maxLength\}/, 'a field cannot hold its limit (Friends\' 500-character reason, S3)');
    assert.match(fn(part('Tile.tsx'), 'Tile'), /accessibilityLanguage=\{lang === 'fr' \? 'fr-FR' : undefined\}/, 'a French tile is not read in French');
    const row = fn(part('ListRow.tsx'), 'ListRow');
    assert.match(row, /<Pill tone="lock" label=\{lock\.label\}/, 'a locked row does not draw its plan badge');
    assert.match(row, /lock\?\.said/, 'a locked row does not say it is locked (the old lockSaid)');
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
    assert.equal(sheet.match(/<FilledButton\b/g)?.length, 1, 'ConfirmSheet draws more than one filled button, so confirm is filled');
    assert.match(sheet, /<FilledButton[^>]*label=\{cancelLabel\}/, 'cancel is not the filled button');
    assert.match(sheet, /<QuietButton[^>]*label=\{confirm\}/, 'a reversible confirm is not the quiet button');
    assert.match(sheet, /<LinkButton[^>]*danger[^>]*label=\{confirm\}/, 'the irreversible confirm is not the danger link (.lnk.dng)');
  });

  test('the page\'s primary reaches one lead card: a sheet shields what it holds, a view placing it in the lead draws exactly one', () => {
    assert.match(part('Sheet.tsx'), /<WithoutPagePrimary>/, 'a LeadCard inside a sheet would draw the page\'s primary a second time');
    for (const file of sources(LOOK).filter((f) => !/\/look\/(parts|cloud|marks)\//.test(f))) {
      const source = strip(readFileSync(file, 'utf8'));
      if (!/primaryIn="lead"/.test(source)) continue;
      assert.equal(source.match(/<LeadCard\b/g)?.length, 1, `look/${relative(LOOK, file)} places the primary in the lead but draws no lead card, or two`);
    }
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
      assert.doesNotMatch(source, /\b(Pressable|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback|Press|Tap)\b/, `look/${relative(LOOK, file)} draws its own control; use a part`);
    }
  });

  test('a view places Cloud through CloudSlot only, so every Cloud names its ground (P7)', () => {
    for (const file of views()) {
      assert.doesNotMatch(strip(readFileSync(file, 'utf8')), /\bCloudStill\b/, `look/${relative(LOOK, file)} draws Cloud without CloudSlot`);
    }
  });

  test('a choice tells a screen reader it is checked, the state radio and checkbox roles carry', () => {
    const option = part('Option.tsx');
    assert.match(option, /state=\{\{ checked: chosen \}\}/);
    assert.match(part('Tap.tsx'), /accessibilityState=\{\{ \.\.\.state, disabled: !!disabled \}\}/);
    assert.doesNotMatch(option, /\bselected:/, 'a radio announced as selected has no checked state on Android');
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
    assert.match(fn(buttons, 'IconButton'), /<Tap\b[^>]*\blabel=\{label\}/);
    assert.match(part('Tap.tsx'), /accessibilityLabel=\{label\}/);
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
      assert.match(source, /^import Reanimated\b.*from 'react-native-reanimated';$/m, `${file} does not move through the engine`);
      assert.doesNotMatch(source, /\bAnimated\b/, `${file} moves through the legacy Animated module, a list that only shrinks (motion.test.ts)`);
    }
  });

  test('a toast replaced or cut short is not reported done; a sheet leaves the way it came', () => {
    assert.match(part('Toast.tsx'), /\(finished\) => \{ if \(finished\) done\.current\(\); \}/, 'the toast calls onDone when its leave is cancelled, which dismisses the next toast');
    const sheet = part('Sheet.tsx');
    assert.match(sheet, /<Modal visible=\{present\}/, 'the sheet vanishes on close instead of leaving the way it came (ios.md)');
    assert.match(sheet, /if \(finished && !open\) setPresent\(false\)/, 'the sheet unmounts before its exit lands, or a cancelled exit unmounts it');
  });
});

describe('the room has its own dark scope and status bar (audit L1)', () => {
  test('RoomScope pins dark and sets a light status bar for its subtree', () => {
    const room = part('RoomScope.tsx');
    assert.match(room, /<ModeScope mode="dark">/);
    assert.match(room, /<StatusBar[^>]*style="light"/);
  });
});

describe('the parts keep what the old parts already did (design review, S2)', () => {
  test('the lead card\'s button stands off the lead (3 to 1) and its words off the button (4.5 to 1) in all four sets (R10)', () => {
    for (const theme of LOOK_THEMES) for (const mode of ['light', 'dark'] as const) {
      const { lead, fill, ink } = leadButton(theme, mode, lookColours[theme][mode]);
      assert.ok(contrast(fill, lead) >= 3, `${theme} ${mode}: the lead's button is ${contrast(fill, lead).toFixed(2)} to 1 on the lead`);
      assert.ok(contrast(ink, fill) >= 4.5, `${theme} ${mode}: the button's words are ${contrast(ink, fill).toFixed(2)} to 1`);
    }
    assert.match(part('Card.tsx'), /leadButton\(theme, mode, c\)/, 'LeadCard does not take its colours from leadButton');
  });

  test('every tappable part presses through Tap: it scales on the press spring, deeper for tiles, still under Reduce Motion (DESIGN.md, The press)', () => {
    const tap = part('Tap.tsx');
    assert.match(tap, /useReduceMotion\(\)/);
    assert.match(tap, /pressTo\(scale, tile \? PRESS_SCALE_TILE : PRESS_SCALE, reduced\)/);
    for (const file of ['Buttons.tsx', 'Option.tsx', 'ListRow.tsx']) {
      const source = part(file);
      assert.doesNotMatch(source, /<Pressable\b/, `${file} draws its own press`);
      assert.doesNotMatch(source, /opacity: pressed/, `${file} dims on press instead of scaling`);
      assert.match(source, /<Tap\b/, `${file} does not press through Tap`);
    }
    assert.match(fn(part('Buttons.tsx'), 'IconButton'), /<Tap\b[^>]*\btile\b/, 'the icon button does not press like a tile');
    assert.match(part('Option.tsx'), /<Tap\b[^>]*\btile\b/, 'an option does not press like a tile');
  });

  test('a choice says checked on every platform, the web included', () => {
    assert.match(part('Option.tsx'), /\bchecked=\{chosen\}/);
    assert.match(part('Tap.tsx'), /aria-checked=\{checked\}/);
  });

  test('while ConfirmSheet works, its confirm is off and says so', () => {
    const buttons = part('Buttons.tsx');
    for (const name of ['QuietButton', 'LinkButton']) assert.match(fn(buttons, name), /\bdisabled\?: boolean/, `${name} cannot be turned off`);
    const sheet = part('ConfirmSheet.tsx');
    assert.match(sheet, /<QuietButton[^>]*disabled=\{busy\}/);
    assert.match(sheet, /<LinkButton[^>]*disabled=\{busy\}/);
  });

  test('the sheet can be left without sight and scrolls a long body (audit.native, DESIGN.md Layout)', () => {
    const sheet = part('Sheet.tsx');
    assert.match(sheet, /onAccessibilityEscape=\{onClose\}/, 'VoiceOver\'s escape does not close the sheet, and the scrim is hidden behind the modal');
    assert.match(sheet, /onShow=\{focusTitle\}/, 'focus does not move to the title when the sheet opens');
    assert.match(sheet, /setAccessibilityFocus\(/);
    assert.match(sheet, /\{\.\.\.gesture\.panHandlers\}/, 'the grabber is drawn but nothing drags it');
    assert.match(sheet, /<ScrollView\b/);
    assert.match(sheet, /maxHeight: '94%'/);
    assert.match(sheet, /<KeyboardAvoidingView\b/);
  });

  test('the page keeps a field and its footer above the keyboard', () => {
    const page = part('Page.tsx');
    assert.match(page, /<KeyboardAvoidingView\b/);
    assert.match(page, /keyboardShouldPersistTaps="handled"/);
  });

  test('an error and a toast are spoken on iOS, which has no live regions; a field\'s error is tied to it on the web', () => {
    const field = part('Field.tsx');
    assert.match(field, /announceForAccessibility\(error\)/);
    assert.match(field, /'aria-invalid': 'true'/);
    assert.match(field, /'aria-describedby': errorId/);
    assert.match(part('Toast.tsx'), /announceForAccessibility\(message\)/);
  });

  test('a header with no title draws no empty heading', () => {
    assert.match(part('Header.tsx'), /\{title \? <Text accessibilityRole="header"/);
  });
});
