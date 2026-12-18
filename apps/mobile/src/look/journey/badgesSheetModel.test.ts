import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { badgesSheet } from './badgesSheetModel.ts';

const badge = (id: string, when: string | null) => ({ id, title: id, line: `How ${id}`, when, medal: 'next' as const, label: id });
const shelf = (earned: number) => ({
  heading: 'Badges', nextHeading: 'Next up', empty: earned === 0 ? 'Badges you earn show here.' : null,
  earned: Array.from({ length: earned }, (_, n) => badge(`e${n}`, 'Earned 3 October 2026')),
  next: [badge('n1', null), badge('n2', null), badge('n3', null)],
});
const streak = (count: number) => ({ count, lit: count > 0, words: `${count}-day streak`, longest: null, week: [], label: '' });

describe('the badges sheet in the new look (Keepsakes, S6)', () => {
  test('nothing earned yet: one line says what will appear, no zero tiles, the three next up stay', () => {
    const s = badgesSheet({ shelf: shelf(0), streak: streak(2) });
    assert.equal(s.state, 'ready');
    assert.equal(s.empty, 'Badges you earn show here.');
    assert.deepEqual(s.earned, []);
    assert.equal(s.next.length, 3);
  });
  test('Cloud peeks, curious', () => {
    assert.deepEqual(badgesSheet({ shelf: shelf(1), streak: streak(1) }).cloud, { mood: 'curious', pose: 'peek' });
  });
  test('the streak card never reads "0-day streak": at zero the weekly line stands in (bn:228, confirmed in progressView.ts:84)', () => {
    assert.equal(badgesSheet({ shelf: shelf(0), streak: streak(0) }).streak, null);
    assert.equal(badgesSheet({ shelf: shelf(0), streak: streak(4) }).streak?.words, '4-day streak');
  });
  test('earned badges show, newest first as the shelf orders them', () => {
    assert.deepEqual(badgesSheet({ shelf: shelf(2), streak: null }).earned.map((b) => b.id), ['e0', 'e1']);
  });
  test('unread game layer: the sheet says nothing it cannot read', () => {
    const s = badgesSheet({ shelf: null, streak: null });
    assert.equal(s.state, 'unread');
    assert.equal(s.streak, null);
  });

  test('an earned badge keeps its date, as the old shelf drew it (S6 push review)', () => {
    const sheet = readFileSync(new URL('./BadgesSheet.tsx', import.meta.url), 'utf8').replace(/\s+/g, ' ');
    assert.match(sheet, /\{b\.when !== null \? <Text style=\{\[t\.body\(12\), \{ color: c\.muted, textAlign: 'center' \}\]\}>\{b\.when\}<\/Text> : null\}/, 'the sheet drops "Earned 3 October 2026"');
  });

  test('every tile is the same width, so the medals line up however many share a row (S6 design review)', () => {
    const sheet = readFileSync(new URL('./BadgesSheet.tsx', import.meta.url), 'utf8');
    assert.match(sheet, /style=\{\{ flexBasis: '30%', alignItems: 'center', gap: 4 \}\}/);
    assert.doesNotMatch(sheet, /flexGrow/);
  });
});
