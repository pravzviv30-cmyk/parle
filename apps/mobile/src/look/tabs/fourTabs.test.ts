/**
 * Four tabs and the day loop (stage 6 S3b; founder 2026-12-15, ux-structure
 * changes 1 and 5). Source read as text, no renderer, as in tabsKept.test.ts.
 * The pure decisions are tested in nav/tabBar.test.ts and the look models.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ');

describe('four tabs in the new look', () => {
  test('the new tab bar draws only the four tabs and lights Speak on the library', () => {
    const bar = read('./LookTabBar.tsx');
    assert.match(bar, /state\.routes\.filter\(\(route\) => \(LOOK_TABS as readonly string\[\]\)\.includes\(route\.name\)\)/, 'LookTabBar does not keep to the four tabs');
    assert.match(bar, /lookTabFor\(state\.routes\[state\.index\]\?\.name \?\? ''\)/, 'LookTabBar does not light the tab the focused route belongs to');
  });

  test('the four tabs draw through the TabBar part, so the current one is its content-sized outlined pill with its label (Mélange, MF)', () => {
    const bar = read('./LookTabBar.tsx');
    assert.match(bar, /import \{ TabBar, type TabItem \} from '\.\.\/parts\/TabBar\.tsx'/, 'LookTabBar does not use the TabBar part');
    assert.match(bar, /return <TabBar items=\{items\} activeKey=\{[^}]*\}\s*onSelect=\{onSelect\} \/>;/, 'LookTabBar draws a bar of its own');
    assert.doesNotMatch(bar, /Pressable|borderWidth|borderRadius|backgroundColor/, 'LookTabBar styles its tabs itself, beside the part');
    const tab = read('../parts/TabBar.tsx');
    assert.match(tab, /borderWidth: active \? lookLines\.outline : 0, borderColor: c\.ink, borderRadius: lookRadii\.pill/, 'the current tab is not an outlined pill');
    assert.match(tab, /flexGrow: active \? 0 : 1, flexShrink: active \? 0 : 1, flexBasis: active \? 'auto' : 0/, 'the current tab is not sized to its words');
    assert.match(tab, /numberOfLines=\{1\}[^>]*>\{item\.label\}<\/Text>/, 'a tab drops its label');
    assert.doesNotMatch(readFileSync(new URL('./LookTabBar.tsx', import.meta.url), 'utf8'), /Citron|Corail/, 'LookTabBar still names a retired theme');
  });

  test('the old look keeps its five tabs: LuvaniTabBar is not narrowed', () => {
    assert.doesNotMatch(read('../../nav/LuvaniTabBar.tsx'), /LOOK_TABS|lookTabFor/);
  });

  test('the library has a back to Speak, on screen and on Android\'s back', () => {
    const view = read('../explore/ExploreView.tsx');
    assert.match(view, /<ScreenHeader title=\{LIBRARY_COPY\.title\} onBack=\{a\.back\}/, 'the library has no back');
    assert.match(view, /back: \(\) => nav\.navigate\(LIBRARY_COPY\.back\)/, 'back does not return to Speak');
    assert.match(view, /useHardwareBack\(focused, \(\) => nav\.navigate\(LIBRARY_COPY\.back\)\)/, 'Android back does not take the library back to Speak');
  });

  test('Speak draws the library rows and the scene brief', () => {
    const speakView = read('../speak/SpeakView.tsx');
    assert.match(speakView, /const which = speakPrimary\(s\.view, s\.brief !== null\);/, 'Speak does not pin Start when the brief shows');
    assert.match(speakView, /<View style=\{\{ alignSelf: 'stretch', gap: 10, marginTop: 8 \}\}>/, 'the brief sits too close to the title');
    const view = read('../speak/SpeakView.tsx');
    assert.match(view, /case 'library':/, 'Speak has no library section');
    assert.match(view, /s\.library\.map\(/, 'Speak does not draw the library rows');
    assert.match(read('../../tabs/useSpeakLookData.ts'), /library: libraryRows\(/, 'the library rows are not libraryRows');
    assert.match(view, /sceneBrief\(/, 'the lead does not draw the scene brief');
  });
});

describe('the day loop on Today', () => {
  test('Today draws the loop and no longer draws After this or Today\'s three', () => {
    const view = read('../today/TodayView.tsx');
    assert.match(view, /screen\.loop/, 'Today does not draw the loop');
    assert.doesNotMatch(view, /screen\.after|screen\.three|threeCloud/, 'Today still draws After this or the quests');
  });

  test('the weekly line sits under the day dots, so its longer words never crowd them (browser pass)', () => {
    assert.match(read('../today/TodayView.tsx'), /<View style=\{\{ gap: 8 \}\}> <View aria-hidden style=\{\{ flexDirection: 'row', gap: 4 \}\}>/, 'the week words share a row with the dots');
  });

  test('the loop\'s facts and doors: today\'s activity, the scene preview for the warm-up, the recommended sitting for Lock it in', () => {
    const hook = read('../../tabs/useTodayLookData.ts');
    assert.match(hook, /dayLoopFacts\(owned\.activity, dayStart\.getTime\(\)\)/, 'the loop is not read from today\'s activity');
    assert.match(hook, /const lead = leadWithFix\(baseLead, fix !== null\);/, 'a past fix can take the lead from the day\'s loop again');
    assert.match(hook, /const ready = owned !== null && recommendation\(\{ resumable: null, deck: owned\.deck, bank: owned\.bank, packs: owned\.packs, now: owned\.now \}\)\.kind === 'start';/, 'Lock it in is offered without checking the recommended sitting has targets');
    assert.match(hook, /loop: \{ warmup: warmup !== null, \.\.\.facts, ready \}/, 'the loop is not told whether the sitting is ready');
    assert.match(hook, /action === 'warmup' && warmup !== null\) nav\.navigate\('ScenePreview', \{ missionId: warmup \}\)/, 'Warm up does not open the scene preview');
    assert.match(hook, /action === 'lockIn'\) nav\.navigate\('Drill', practiceRouteParams\(\{ origin: 'recommended', packId: null, exposed: false \}\)\)/, 'Lock it in does not open the recommended sitting');
    assert.doesNotMatch(hook, /useQuests|questsCardView/, 'Today still reads the XP quests');
  });
});
