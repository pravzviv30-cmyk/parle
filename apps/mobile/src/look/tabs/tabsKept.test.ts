/**
 * What the old tabs do that the new look keeps (stage 6 S3 push check, F1392
 * to F1395). Source read as text, no renderer, as in friendsLook.test.ts.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ');

describe('the new tabs keep what the old tabs do', () => {
  test('Today mounts the first-run arrival, ready once its read has landed, as HomeTab does', () => {
    const view = read('../today/TodayView.tsx');
    assert.match(view, /<HomeArrival tutorName=\{[^}]+\} ready=\{[^}]+\} \/>/, 'TodayView does not mount HomeArrival');
    assert.match(read('../../tabs/useTodayLookData.ts'), /arrival: \{ tutorName, ready: owned !== null && !failed \}/, 'the arrival is not ready on the landed read');
  });

  test('Today\'s starter lead keeps its tutor and plans doors, by the old rules', () => {
    assert.match(read('../today/TodayView.tsx'), /<StarterContinuation initial=\{starter\} bare onTutor=\{[^}]+\} onPlans=\{[^}]+\} \/>/, 'the starter lead lost a door');
    const hook = read('../../tabs/useTodayLookData.ts');
    assert.match(hook, /starterTutorOpen\(\{ live, billing, answered: billingRead\?\.answered \?\? false \}\)/, 'the tutor door is not starterTutorOpen');
    assert.match(hook, /offersPlans\(billing\)/, 'the plans door is not offersPlans');
  });

  test('the tab bar keeps the Practice dot, its spoken label and the tab announcement', () => {
    const bar = read('./LookTabBar.tsx');
    for (const kept of ['useDueCount(', 'tabDot(', 'tabAccessibilityLabel(', 'announceTab(']) assert.ok(bar.includes(kept), `LookTabBar lost ${kept}`);
    const part = read('../parts/TabBar.tsx');
    assert.match(part, /accessibilityLabel=\{item\.spoken \?\? item\.label\}/, 'the tab does not speak its label');
    assert.match(part, /item\.dot \?/, 'the tab draws no dot');
  });

  test('Speak carries the board\'s Profile button in the header; the library (S3b) is a page with a back, not a tab', () => {
    assert.match(read('../speak/SpeakView.tsx'), /<ScreenHeader title=\{\w+\} trailing=\{<IconButton label="Profile"/, 'Speak has no Profile button');
    assert.doesNotMatch(read('../explore/ExploreView.tsx'), /label="Profile"/, 'the library still carries the tabs\' Profile button');
  });

  test('the lead\'s other way in is a link under its filled button', () => {
    const card = read('../parts/Card.tsx');
    assert.match(card, /<FilledButton[^>]*\/> <\/View> : null\} \{after\}/, 'LeadCard does not draw after under the primary');
    assert.match(read('../today/TodayView.tsx'), /<LeadCard after=\{button\(lead\.link, 'link', true\)\}>/, 'Today does not put its link under the filled button');
  });

  test('the data hooks keep the old tabs\' fences on locked and owned doors', () => {
    assert.ok(read('../../tabs/usePracticeLookData.ts').includes('tapThrough('), 'Practice lost tapThrough');
    assert.ok(read('../../tabs/useSpeakLookData.ts').includes('tapThrough('), 'Speak lost tapThrough');
    assert.match(read('../../tabs/useJourneyLookData.ts'), /openLock: \(feature: string\) => \{ if \(owned\(\)\)/, 'Journey\'s lock opens unfenced');
  });
});
