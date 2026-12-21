/**
 * The source contracts for the redesign's shared parts (stage 6, S2; Mélange, MF; plan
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
 * - the room has its own dark scope and status bar (audit L1), and draws the stage set;
 * - Holo's shapes: pills outlined in 2 points, one filled; colours from partModel (MF).
 * The view rules are checked against every file under look/ outside parts/
 * and cloud/, so the first S3 view to break one fails here.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { partMotion, TOAST_ABOVE_FOOTER, TOAST_HOLD_MS, type MovingPart } from './partModel.ts';
import { lookText } from './text.ts';
import { lookType } from '../tokens.ts';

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
  'SwitchMark.tsx': ['SwitchMark'],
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

  test('cards take their one radius; the tab bar its label size and icon size', () => {
    const card = part('Card.tsx');
    assert.match(card, /lookRadii\.card\b(?!\[)/, 'Card does not take the card radius');
    assert.match(fn(card, 'Card'), /<Tap\b/, 'a card that opens something does not press through Tap (S3)');
    assert.match(fn(card, 'Card'), /c\.sun\b/, 'Card has no sun card (theme.css .card.sun, S3)');
    assert.ok(part('Tile.tsx').includes('lookRadii.tileCard'), 'Tile does not take the tile radius (theme.css .tile 20)');
    // The chip's colours, its sun chip and its chip on a sun card included, are chipShape's (partModel.test.ts measures them).
    assert.match(fn(part('Chip.tsx'), 'Chip'), /chipShape\(sun \? 'sun' : onSun \? 'onSun' : 'plain', !!on, c\)/, 'Chip does not take its colours from chipShape');
    assert.match(fn(part('Field.tsx'), 'Field'), /maxLength=\{maxLength\}/, 'a field cannot hold its limit (Friends\' 500-character reason, S3)');
    assert.match(fn(part('Tile.tsx'), 'Tile'), /accessibilityLanguage=\{lang === 'fr' \? 'fr-FR' : undefined\}/, 'a French tile is not read in French');
    const row = fn(part('ListRow.tsx'), 'ListRow');
    assert.match(row, /<Pill tone="lock" label=\{lock\.label\}/, 'a locked row does not draw its plan badge');
    assert.match(row, /lock\?\.said/, 'a locked row does not say it is locked (the old lockSaid)');
    assert.match(card, /lookRadii\.lead\b(?!\[)/, 'LeadCard does not take the lead radius');
    const tabs = part('TabBar.tsx');
    assert.ok(tabs.includes('lookType.text.tab'), 'tab labels are not 11');
    assert.ok(tabs.includes('lookLines.tabIcon'), 'tab icons are not 24');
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

  test('each primary action placement forwards disabled separately from waiting', () => {
    for (const host of ['Page.tsx', 'Card.tsx', 'Sheet.tsx']) {
      assert.match(part(host), /<FilledButton[^>]*disabled=\{primary.disabled\}/, host);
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
  test('RoomScope pins dark, marks the room so useLook hands its subtree the stage set, and sets a light status bar', () => {
    const room = part('RoomScope.tsx');
    assert.match(room, /<ModeScope mode="dark">\s*<RoomOn>/);
    assert.match(room, /<StatusBar[^>]*style="light"/);
    const appearance = strip(readFileSync(join(LOOK, '..', 'main', 'bTheme.tsx'), 'utf8'));
    assert.match(appearance, /colours: lookSet\(mode, room\)/, 'useLook does not hand the room its stage set');
  });
});

describe('Holo\'s shapes, coloured by partModel (Mélange, MF)', () => {
  test('the filled and quiet buttons are pills from pillShape; the quiet one is outlined in 2 points', () => {
    const buttons = part('Buttons.tsx');
    assert.match(fn(buttons, 'FilledButton'), /pillShape\(waiting \|\| disabled \? 'waiting' : 'filled', !!onLead, c\)/);
    assert.match(fn(buttons, 'FilledButton'), /state=\{\{ busy: !!waiting \}\} disabled=\{waiting \|\| disabled\}/);
    const quiet = fn(buttons, 'QuietButton');
    assert.match(quiet, /pillShape\('outlined', !!onLead, c\)/);
    assert.match(quiet, /borderWidth: lookLines\.outline/);
    assert.doesNotMatch(buttons, /\bonQuiet\b/, 'the quiet button still takes the old quiet fill');
  });

  test('the link is ExtraBold with a 2 point underline drawn 4 below its words', () => {
    const link = fn(part('Buttons.tsx'), 'LinkButton');
    assert.match(link, /t\.strong\('body'\)/);
    assert.match(link, /borderBottomWidth: lookLines\.outline, paddingBottom: 4/);
  });

  test('an option is a pill with a 24 point ring at the right, ticked when chosen', () => {
    const option = fn(part('Option.tsx'), 'Option');
    assert.match(option, /optionShape\(chosen, c\)/);
    assert.match(option, /borderRadius: lookRadii\.pill/);
    assert.match(option, /width: 24, height: 24/);
    assert.match(option, /<OkMark size=\{\d+\} colour=\{o\.tick\} \/>/);
  });

  test('a field is outlined in ink at rest, one point heavier when focused, and the error colour when wrong', () => {
    const field = fn(part('Field.tsx'), 'Field');
    assert.match(field, /const width = focused \? lookLines\.field \+ 1 : lookLines\.field;/);
    assert.match(field, /const border = error \? c\.error : c\.ink;/);
    assert.match(field, /paddingHorizontal: 18 - width/, 'the words move when the outline thickens');
  });

  test('cards and the tab bar take the light-only shadow; the tab bar\'s current tab is an outlined pill with its label', () => {
    assert.match(part('Card.tsx'), /const shadow = lookShadow\(mode, room\);/);
    const tabs = part('TabBar.tsx');
    assert.match(fn(tabs, 'TabBar'), /const shadow = lookShadow\(mode, room\);/);
    const tab = fn(tabs, 'Tab');
    assert.match(tab, /borderWidth: active \? lookLines\.outline : 0/);
    assert.match(tab, /flexDirection: active \? 'row' : 'column'/);
    // On the web `flex: 0` is a zero basis: the current tab shrank to 44 while its
    // pill stayed 93 to 105 wide, over its neighbours at 320 (push review, MF).
    assert.match(tab, /flexGrow: active \? 0 : 1, flexShrink: active \? 0 : 1, flexBasis: active \? 'auto' : 0/,
      'the current tab can shrink below its pill, so it spills over the next tab at 320');
    assert.doesNotMatch(tab, /\bflex: active/, 'a flex shorthand on the tab gives the current tab a zero basis on the web');
  });

  test('shapes that only decorate take the line colour: skeleton blocks, the bar\'s track, the rule between rows', () => {
    assert.match(part('Skeleton.tsx'), /backgroundColor: c\.line/);
    assert.match(part('Bar.tsx'), /backgroundColor: c\.line, overflow: 'hidden'/);
    assert.match(part('ListRow.tsx'), /borderTopColor: c\.line/);
  });

  test('a tile comes in the three accents as well as the surface and quiet', () => {
    assert.match(fn(part('Tile.tsx'), 'Tile'), /tone\?: 'surface' \| 'sun' \| 'second' \| 'third' \| 'quiet'/);
  });

  test('a control on a colour card takes the card\'s ink, so it never draws the page\'s ink on periwinkle (push review, MF)', () => {
    // In dark the page's ink is near white, about 2 to 1 on periwinkle: a quiet
    // button, link or chip drawn there without onLead or onSun fails R10.
    const cards = /<(Card\b[^>]*?\bsun\b|LeadCard\b)/g;
    let seen = 0;
    for (const file of sources(LOOK).filter((f) => !f.startsWith(PARTS))) {
      const source = strip(readFileSync(file, 'utf8'));
      for (const card of source.matchAll(cards)) {
        const close = card[1]!.startsWith('LeadCard') ? '</LeadCard>' : '</Card>';
        const body = source.slice(card.index! + card[0].length, source.indexOf(close, card.index!));
        for (const control of body.matchAll(/<(QuietButton|LinkButton|FilledButton|Chip)\b[\s\S]*?\/>/g)) {
          seen += 1;
          const wants = control[1] === 'Chip' ? /\bonSun\b|\bsun\b/ : /\bonLead\b/;
          assert.match(control[0], wants, `look/${relative(LOOK, file)}: ${control[0].slice(0, 80)} sits on a colour card without the card's ink`);
        }
      }
    }
    // The floor is the exact count; S3b removed Today's After this card and its chips (10 to 9).
    assert.ok(seen >= 9, `only ${seen} controls found on colour cards; the scan has gone blind`);
  });

  test('words on a colour card in the S7b views take the card\'s ink: rows pass onLead, text never the page\'s ink (F1509)', () => {
    // In dark the page's ink and muted are about 2 and 1 to 1 on periwinkle (the audit of step 4).
    const cards = /<Card\b[^>]*?\bsun\b[^>]*>/g;
    let seen = 0;
    for (const file of ['settings', 'wall', 'plans'].flatMap((dir) => sources(join(LOOK, dir)))) {
      const source = strip(readFileSync(file, 'utf8'));
      for (const card of source.matchAll(cards)) {
        const body = source.slice(card.index! + card[0].length, source.indexOf('</Card>', card.index!));
        for (const row of body.matchAll(/<ListRow\b[\s\S]*?\/>/g)) { seen += 1; assert.match(row[0], /\bonLead\b/, `look/${relative(LOOK, file)}: a ListRow on a colour card without onLead`); }
        for (const text of body.matchAll(/<Text\b[^>]*>/g)) { seen += 1; assert.doesNotMatch(text[0], /color: c\.(ink|muted)\b/, `look/${relative(LOOK, file)}: ${text[0].slice(0, 80)} draws the page's ink on a colour card`); }
      }
    }
    assert.ok(seen >= 3, `only ${seen} rows and words found on S7b colour cards; the scan has gone blind`);
  });

  test('a switch row presses as a switch with its state, and draws the switch instead of On or Off (F1507)', () => {
    const row = part('ListRow.tsx');
    assert.match(row, /role=\{switchOn !== undefined \? 'switch' : 'button'\}/, 'the switch role must come from switchOn being given, not from its value');
    assert.match(row, /checked=\{switchOn\}/, 'an off switch must still say it is off');
    assert.match(row, /disabled=\{disabled\}/, 'a saving switch must keep its role and state, so it is disabled, not a plain view');
    assert.match(row, /<SwitchMark on=\{switchOn\}/);
    const view = strip(readFileSync(join(LOOK, 'settings/SettingsView.tsx'), 'utf8'));
    assert.match(view, /switchOn=\{!!r\.on\}/);
    assert.match(view, /disabled=\{r\.saving\}/);
    assert.doesNotMatch(view, /'On' : 'Off'/, 'the switch shows its state; the words are not drawn beside it');
    for (const file of sources(LOOK)) assert.doesNotMatch(readFileSync(file, 'utf8'), /SwitchKnob/, `look/${relative(LOOK, file)} draws the old look's switch`);
    const sw = part('SwitchMark.tsx');
    assert.match(sw, /switchLook\(on, c\)/);
    assert.match(sw, /borderWidth: lookLines\.outline/);
  });

  test('the toast draws its words in onInk on its ink pill, the pair tokens.test.ts measures (push review, MF)', () => {
    const toast = fn(part('Toast.tsx'), 'Toast');
    assert.match(toast, /backgroundColor: c\.ink\b/);
    assert.match(toast, /\{ color: c\.onInk \}/, 'the toast\'s words are not onInk, so no test measures what it draws');
  });

  test('one theme: no part asks which theme it is in', () => {
    for (const file of sources(LOOK)) {
      const source = strip(readFileSync(file, 'utf8'));
      assert.doesNotMatch(source, /\blookText\(theme\)|\btheme ===|\[theme\]|\bLookTheme\b/, `look/${relative(LOOK, file)} still branches on Citron and Corail`);
    }
  });
});

describe('the parts keep what the old parts already did (design review, S2)', () => {
  test('the lead card takes its colours from leadButton (partModel.test.ts measures them in every set, R10)', () => {
    assert.match(part('Card.tsx'), /leadButton\(c\)/, 'LeadCard does not take its colours from leadButton');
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

describe('the parts answer a press in the hand, once (DESIGN.md Haptics, UX rule 15; F1619, F1620)', () => {
  const HAPTIC = /\b(pressed|tapSettled|soft|arrived|tick|thump|celebrate)\(\)/g;
  const partFiles = () => readdirSync(PARTS).filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));

  test('Tap fires one haptic on a press, never on a touch a scroll takes: a selection tick for a choice, a light impact for any other press', () => {
    const tap = part('Tap.tsx');
    assert.match(tap, /import \{ pressed, tapSettled \} from '\.\.\/\.\.\/motion\/haptics\.ts';/, 'Tap does not reach the haptics seam');
    assert.match(tap, /\bchoice\?: boolean/, 'Tap cannot tell a choice from a press');
    // Press-in fires as the finger lands, before a scroll takes the touch (DESIGN.md, The press).
    assert.match(tap, /onPress=\{\(\) => \{ if \(choice\) tapSettled\(\); else pressed\(\); onPress\(\); \}\}/, 'a press does not answer in the hand');
    assert.doesNotMatch(tap.match(/onPressIn=\{[^}]*\}/)?.[0] ?? '', HAPTIC, 'press-in buzzes, so every scroll that starts on a part buzzes');
    assert.equal(tap.match(HAPTIC)?.length, 2, 'Tap answers a press in more than one place, so one tap can buzz twice');
  });

  test('the press and the tick ask the haptic switch first, so a live microphone or room keeps every part still', () => {
    const native = strip(readFileSync(join(PARTS, '../../motion/haptics.native.ts'), 'utf8'));
    for (const name of ['pressed', 'tapSettled']) {
      assert.match(fn(native, name), /^export function \w+\(\): void \{\n\s+if \(!hapticsEnabled\(\)\) return;/, `${name} does not ask hapticsEnabled() first`);
    }
  });

  test('options and chips tick; buttons, cards, rows and tiles press', () => {
    assert.match(part('Option.tsx'), /<Tap\b[^>]*\bchoice\b/, 'an option does not tick');
    assert.match(fn(part('Chip.tsx'), 'Chip'), /<Tap\b[^>]*\bchoice\b/, 'a chip does not tick');
    for (const file of ['Buttons.tsx', 'Card.tsx', 'ListRow.tsx', 'Tile.tsx']) {
      assert.doesNotMatch(part(file), /<Tap\b[^>]*\bchoice\b/, `${file} ticks like a choice; a press is a light impact`);
    }
  });

  test('the tab bar ticks on press-in when the tab changes, and on the press when nothing pressed in (TalkBack, a keyboard); the open tab stays silent', () => {
    const tab = fn(part('TabBar.tsx'), 'Tab');
    assert.match(part('TabBar.tsx'), /import \{ tapSettled \} from '\.\.\/\.\.\/motion\/haptics\.ts';/, 'the tab bar does not reach the haptics seam');
    assert.match(tab, /onPressIn=\{\(\) => \{ ticked\.current = !active; if \(!active\) tapSettled\(\); press\(PRESS_SCALE\); \}\}/, 'a tab press does not tick, or the open tab ticks');
    assert.match(tab, /onPress=\{\(\) => \{ if \(!active && !ticked\.current\) tapSettled\(\); ticked\.current = false; onSelect\(item\.key\); \}\}/, 'a tab opened with no press-in does not tick, or a touch ticks twice');
    assert.equal(tab.match(HAPTIC)?.length, 2, 'the tab bar answers a press in a third place');
  });

  test('only Tap and the tab bar answer a press; no part celebrates, so celebrate() stays with the real wins', () => {
    for (const file of partFiles().filter((name) => name !== 'Tap.tsx' && name !== 'TabBar.tsx')) {
      const source = part(file);
      assert.ok(!specifiers(source).some((s) => /motion\/haptics/.test(s)), `${file} fires its own haptic beside Tap's`);
      assert.doesNotMatch(source, HAPTIC, `${file} fires its own haptic beside Tap's`);
    }
    for (const file of ['Tap.tsx', 'TabBar.tsx']) assert.doesNotMatch(part(file), /\b(celebrate|arrived|thump|soft|tick)\(\)/, `${file} celebrates a press`);
  });

  test('a view never answers a press itself: its part already has', () => {
    for (const file of sources(LOOK).filter((name) => !/\/look\/parts\//.test(name))) {
      assert.doesNotMatch(strip(readFileSync(file, 'utf8')), /\b(pressed|tapSettled)\(\)/, `look/${relative(LOOK, file)} answers a press its part already answered`);
    }
  });
});

describe('the parts take their type from the named scale (F1621)', () => {
  test('no part passes a literal size: every text style names a step of lookType', () => {
    for (const file of readdirSync(PARTS).filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'text.ts')) {
      const source = part(file);
      assert.doesNotMatch(source, /\.(display|body|bold|strong)\(\s*[\d.]/, `${file} passes a literal type size; name a step of lookType`);
      assert.doesNotMatch(source, /\b(fontSize|lineHeight|letterSpacing):\s*[\d.]/, `${file} sets a literal type metric`);
    }
  });

  test('the moved views name a step too: Settings, the account pages and the wall (stage 6 step 4, F1508)', () => {
    const moved = ['settings', 'wall', 'plans'].flatMap((dir) => sources(join(LOOK, dir)));
    assert.ok(moved.length >= 12, `only ${moved.length} moved views were read`);
    for (const file of moved) {
      const source = strip(readFileSync(file, 'utf8'));
      assert.doesNotMatch(source, /\.(display|body|bold|strong)\(\s*[\d.]/, `look/${relative(LOOK, file)} passes a literal type size; name a step of lookType`);
      assert.doesNotMatch(source, /\b(fontSize|lineHeight|letterSpacing):\s*[\d.]/, `look/${relative(LOOK, file)} sets a literal type metric`);
    }
  });

  test('a named style takes its size from the frozen scale', () => {
    const t = lookText();
    for (const step of ['large', 'body', 'small'] as const) {
      for (const face of [t.body, t.bold, t.strong]) assert.equal(face(step).fontSize, lookType.text[step], `${step} is not lookType.text.${step}`);
    }
    for (const step of ['title1', 'title2', 'title3'] as const) assert.equal(t.display(step).fontSize, lookType.display[step], `${step} is not lookType.display.${step}`);
    assert.equal(t.body().fontSize, lookType.text.body, 'text with no step is not body size');
    assert.equal(t.bold('small').lineHeight, Math.round(lookType.text.small * lookType.text.bodyLineHeight), 'a named step lost its line height');
  });
});
