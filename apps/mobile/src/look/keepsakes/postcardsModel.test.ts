import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { POSTCARDS_COPY, postcardsScreen } from './postcardsModel.ts';

const card = (id: string, at: number | null) => ({ id, at });

describe('Postcards in the new look (batch 6b)', () => {
  test('loading draws blocks and no Cloud (P5)', () => {
    const s = postcardsScreen({ read: 'loading', cards: [] });
    assert.equal(s.state, 'loading');
    assert.equal(s.cloud, null);
    assert.equal(s.primary, null);
  });
  test('could not be read: oops sit, "Read it again" is the one filled button (P1)', () => {
    const s = postcardsScreen({ read: 'failed', cards: [] });
    assert.deepEqual([s.state, s.cloud, s.primary], ['failed', { mood: 'oops', pose: 'sit' }, 'retry']);
    assert.equal(POSTCARDS_COPY.retry, 'Read it again');
  });
  test('none yet: show sit, a dashed empty postcard, "Choose a scene" pinned', () => {
    const s = postcardsScreen({ read: 'ready', cards: [] });
    assert.deepEqual([s.state, s.cloud, s.primary], ['none', { mood: 'show', pose: 'sit' }, 'choose']);
  });
  test('earned: proud perch; the newest is the full card, older ones are rows, no filled button', () => {
    const s = postcardsScreen({ read: 'ready', cards: [card('a', 10), card('b', 30), card('c', null), card('d', 20)] });
    assert.deepEqual([s.state, s.cloud, s.primary], ['earned', { mood: 'proud', pose: 'perch' }, null]);
    assert.equal(s.newest?.id, 'b');
    assert.deepEqual(s.older.map((c) => c.id), ['d', 'a', 'c']);
  });
  test('the header is the decided "Postcards"', () => {
    assert.equal(POSTCARDS_COPY.title, 'Postcards');
  });

  test('the newest postcard\u2019s drawing sits centred under Cloud, not left with a gap (S6 design review)', () => {
    const view = readFileSync(new URL('./PostcardsView.tsx', import.meta.url), 'utf8');
    assert.match(view, /<View aria-hidden style=\{\{ alignSelf: 'center' \}\}><Illustration name=\{newest\.art\} \/><\/View>/);
  });
});
