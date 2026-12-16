import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tutorMemoryState, type TutorMemoryLookInput } from './tutorMemoryLookModel.ts';

const base: TutorMemoryLookInput = {
  title: 'Émilie remembers', summary: 'A few details.', paused: false,
  facts: [{ en: 'Has a dog', kind: 'Something about your life', origin: 'From a conversation' }],
  goals: ['Order coffee'], room: true, empty: 'Nothing yet.', status: null, saving: false,
  correction: 'Balanced',
};
const view = () => readFileSync(new URL('./TutorMemoryView.tsx', import.meta.url), 'utf8');

describe('Tutor memory in the new look', () => {
  test('Clear remembered details? asks with cancel filled and clear quiet in the error colour', () => {
    const s = tutorMemoryState(base);
    assert.equal(s.clear.title, 'Clear remembered details?');
    assert.equal(s.clear.cancel, 'Keep details');
    assert.equal(s.clear.confirm, 'Clear remembered details');
    assert.equal(s.clear.irreversible, true);
    assert.match(view(), /<ConfirmSheet[^>]*irreversible/);
  });

  test('the correction style is a row with the current level that opens Corrections, not an editor', () => {
    const s = tutorMemoryState(base);
    assert.deepEqual(s.correction, { title: 'How your tutor corrects you', value: 'Balanced', open: 'Corrections' });
    assert.doesNotMatch(view(), /withStrictness|STRICTNESS_OPTIONS/);
  });

  test('no filled button on the page; clear shows only when there is something to clear', () => {
    const s = tutorMemoryState(base);
    assert.equal(s.primary, null);
    assert.equal(s.showClear, true);
    assert.equal(tutorMemoryState({ ...base, facts: [] }).showClear, false);
    assert.equal(tutorMemoryState({ ...base, facts: [] }).emptyLine, 'Nothing yet.');
  });
});
