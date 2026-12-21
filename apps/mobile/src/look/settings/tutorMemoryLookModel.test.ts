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

describe('tutor memory after the S7b push review (stage 6 step 4)', () => {
  test('each Edit, Forget and Remove says which fact or goal it acts on, as the old screen did (F1512)', () => {
    const src = view();
    for (const said of ['said={`Edit: ${fact.en}`}', 'said={`${s.forgetOne}: ${fact.en}`}', 'said={`Edit goal: ${goal}`}', 'said={`${s.goals.remove}: ${goal}`}']) {
      assert.ok(src.includes(said), `TutorMemoryView lost ${said}`);
    }
    const chip = readFileSync(new URL('../parts/Chip.tsx', import.meta.url), 'utf8');
    assert.match(chip, /<Tap choice label=\{said \?\? label\}/, 'the chip does not say its own words to a screen reader');
  });
});
