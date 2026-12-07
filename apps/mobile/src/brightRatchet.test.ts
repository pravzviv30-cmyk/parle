/**
 * The fixed-colour ratchet (stage 6 S1, audit H3; ported by hand from the
 * paused branch's F1409). A themed file, one that reads `useB()` or takes the
 * tokens as `t: B`, says it follows the appearance; every read it makes of a
 * fixed Bright Luvani colour skips that. As screens move to Citron and Corail
 * under look/, these reads go, so the count may only fall: a rise fails, and a
 * fall fails until the table below is lowered to match, so it is always true.
 *
 * Bright Luvani's sets only. The Citron and Corail values in palette.ts are
 * named by look/tokens.ts and are not counted.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('.', import.meta.url));

/** Bright's static sets. Each name lists the keys that are a drawing's own colour and are not counted. */
const FIXED_BRIGHT: Record<string, readonly string[]> = {
  paper: [], colour: [], pastel: [], accent: [], boldRhythm: [], textOn: [], onColour: [], segmentPending: [], rungColor: [], passwordMeter: [], lip: [],
  signal: ['live'], // the orb's coral, a mark in every mode
  streakCelebration: ['flame', 'orange', 'gold', 'tipHighlight', 'coreHighlight'], // the flame drawing's own colours
};
/** Bright's per-mode sets: only a read pinned to `.light` or `.dark` skips the mode; `b[mode]` follows it. */
const BY_MODE = ['b', 'mainApp'];
// Not counted: orb, onOrb (the voice circle's state colours), highlight, mascot,
// mainArtColours, lilac, cloudOrb (drawing colours), sky (Today's own clock),
// providerBrand, welcomeDividerInk, welcomeGlowColour (required or founder art),
// and the Citron and Corail sets (look/tokens.ts).

/** Hooks that hand out Bright Luvani's colours, which a look/ file reads through useLook() instead. */
const BRIGHT_HOOKS = ['useB', 'useThemedStyles', 'useMainAppearance'];

/** The Bright hooks a file imports, by their exported names. */
export function brightHooks(src: string): string[] {
  const names: string[] = [];
  for (const m of src.matchAll(/import\s*(?:type\s+)?\{([^}]*)\}\s*from\s*['"][^'"]*['"]/g)) {
    for (const part of m[1]!.split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0]!;
      if (BRIGHT_HOOKS.includes(name)) names.push(name);
    }
  }
  return names;
}

/** The lines of a themed file that read a fixed Bright colour, or null when the file is not themed. */
export function fixedBrightReads(src: string): number[] | null {
  if (!/\bconst \w+ = useB\(\)/.test(src) && !/[(,]\s*\w+: B\b(?![\w.])/.test(src)) return null;
  const local = new Map<string, string>();
  for (const m of src.matchAll(/import\s*(?:type\s+)?\{([^}]*)\}\s*from\s*'[^']*\/(?:palette|theme)(?:\.ts)?'/g)) {
    for (const part of m[1]!.split(',')) {
      const [name, alias] = part.trim().split(/\s+as\s+/);
      if (name && (name in FIXED_BRIGHT || BY_MODE.includes(name))) local.set(alias ?? name, name);
    }
  }
  if (local.size === 0) return [];
  // Imports and comments read nothing; their characters are blanked so the line numbers hold.
  const code = src
    .replace(/import\s[^;]*?from\s*'[^']*';/g, (s) => s.replace(/[^\n]/g, ' '))
    .replace(/\/\*[\s\S]*?\*\//g, (s) => s.replace(/[^\n]/g, ' '))
    .replace(/(?<![:'"\w])\/\/[^\n]*/g, (s) => ' '.repeat(s.length));
  // A read is `name.key`, `name[...]`, or the whole set taken as a value (`= name;`); `typeof name` is a type.
  const re = new RegExp(`(typeof\\s+)?(?<![\\w.$])(${[...local.keys()].join('|')})(?:\\.(\\w+)|(\\[)|(?<==\\s*\\w+)(?=\\s*[;,)\\n]))`, 'g');
  const lines: number[] = [];
  for (const m of code.matchAll(re)) {
    if (m[1]) continue;
    const name = local.get(m[2]!)!;
    if (BY_MODE.includes(name) ? m[3] !== 'light' && m[3] !== 'dark' : FIXED_BRIGHT[name]!.includes(m[3] ?? '')) continue;
    lines.push(code.slice(0, m.index).split('\n').length);
  }
  return lines;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

/** Reads of a fixed Bright colour per themed file, measured on main at 19c16323 (2026-12-07): 158 reads in 25 files. */
const FIXED_BRIGHT_READS: Record<string, number> = {
  'ConvoScreen.tsx': 1,
  'SessionView.tsx': 1,
  'SummaryScreen.tsx': 1,
  'auth/SignUpScreen.tsx': 9,
  'components.tsx': 72,
  'dev/OnboardingPreview.tsx': 4,
  'drill/SittingBar.tsx': 1,
  'drill/SpokenAttempt.tsx': 1,
  'drill/kinds/RepeatThisView.tsx': 1,
  'friends/InviteFriendsScreen.tsx': 2,
  'game/StreakParts.tsx': 2,
  'goals/GoalStepScreen.tsx': 3,
  'icons/IconTile.tsx': 1,
  'layout.tsx': 7,
  'missions/ListeningPreview.tsx': 2,
  'missions/MissionsScreen.tsx': 7,
  'nav/RootNavigator.tsx': 1,
  'onboarding/FirstSceneScreen.tsx': 10,
  'onboarding/PreAccountOnboarding.tsx': 6,
  'practice/NextTaskCard.tsx': 6,
  'progress/WeekWrappedScreen.tsx': 5,
  'settings/SettingsAppearance.tsx': 10,
  'settings/SwitchRow.tsx': 2,
  'tutor/MissionWin.tsx': 1,
  'tutor/VoiceOrb.tsx': 2,
};

describe('the fixed Bright Luvani colours in themed files can only fall (stage 6 S1, audit H3)', () => {
  test('the scan sees each shape of read, and none of the shapes that are not one', () => {
    const fixture = [
      `import { paper, colour as c, b, signal, orb, highlight, pastel } from '../palette.ts';`,
      `function A() { const t = useB(); const k = 'ink';`,
      `  const fill = pastel;`,
      `  return [c.sun, paper[k], b.light.ink, signal.good,`,
      `    b[t.mode].ink, signal.live, orb.speaking, highlight, t.ground, b.dark.text]; }`,
      `// c.sun in a comment`,
      `type P = typeof paper.ground;`,
    ].join('\n');
    assert.deepEqual(fixedBrightReads(fixture), [3, 4, 4, 4, 4, 5]);
    assert.equal(fixedBrightReads(`const x = paper.ink;`), null, 'a file with no theme is not themed');
  });

  test('no themed file reads more fixed Bright colours than the table, and the table is exact', () => {
    const measured: Record<string, number> = {};
    for (const file of [...walk(SRC), join(SRC, '..', 'App.tsx')]) {
      if (file.includes(`${join(SRC, 'look')}`)) continue;
      const reads = fixedBrightReads(readFileSync(file, 'utf8'));
      if (reads && reads.length > 0) measured[relative(SRC, file)] = reads.length;
    }
    if (process.env.LUVANI_MEASURE_RATCHET === '1') console.log(JSON.stringify(measured, null, 2));
    for (const [file, count] of Object.entries(measured)) {
      const allowed = FIXED_BRIGHT_READS[file] ?? 0;
      assert.ok(count <= allowed, `${file} reads ${count} fixed Bright colours, over its ${allowed}: take the colour from the theme`);
    }
    for (const [file, allowed] of Object.entries(FIXED_BRIGHT_READS)) {
      assert.equal(measured[file] ?? 0, allowed, `${file} fell to ${measured[file] ?? 0} from ${allowed}: lower the table to match`);
    }
  });

  test('the hooks that hand out Bright colours are seen, whatever the quotes', () => {
    assert.deepEqual(brightHooks(`import { useB, useLook } from '../main/bTheme.tsx';\nimport { useThemedStyles as styled } from "../main/bTheme";\nimport { useMainAppearance } from '../main/MainAppearance.tsx';`),
      ['useB', 'useThemedStyles', 'useMainAppearance']);
    assert.deepEqual(brightHooks(`import { useLook } from '../main/bTheme.tsx';\nimport { lookColours } from './tokens.ts';`), []);
  });

  test('look/ reads no Bright Luvani set at all', () => {
    for (const file of walk(join(SRC, 'look'))) {
      const src = readFileSync(file, 'utf8');
      assert.deepEqual(brightHooks(src), [], `${relative(SRC, file)} reads Bright through a hook; use useLook()`);
      for (const m of src.matchAll(/import\s*(?:type\s+)?\{([^}]*)\}\s*from\s*'[^']*\/(?:palette|theme)(?:\.ts)?'/g)) {
        const names = m[1]!.split(',').map((part) => part.trim().split(/\s+as\s+/)[0]!).filter((name) => name in FIXED_BRIGHT || BY_MODE.includes(name));
        assert.deepEqual(names, [], `${relative(SRC, file)} imports Bright's ${names.join(', ')}`);
      }
    }
  });
});
