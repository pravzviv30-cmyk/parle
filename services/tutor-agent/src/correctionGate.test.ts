import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleCoachItem } from '@luvani/brain';
import { gateCorrections } from './correctionGate.ts';

const slip = (quote: string, better: string) => sampleCoachItem({ kind: 'grammar-slip', quote, better, weight: 'minor' });
const blocking = sampleCoachItem({ kind: 'blocking-error', quote: "J'habite à Londres", better: 'Un café, s’il vous plaît' });

test('R1 keeps a finding whose quote the learner said and withholds one they did not', () => {
  const said = "Je voudrais un café, s'il vous plaît.";
  const heard = slip('un café', 'un café crème');
  const invented = slip('une café', 'un café');
  const gate = gateCorrections(said, [heard, invented], false);
  assert.deepEqual(gate.coach, [heard]);
  assert.deepEqual(gate.withheld, [{ kind: 'grammar-slip', quote: 'une café', better: 'un café', rule: 'R1' }]);
  assert.equal(gate.askAgain, false);
  assert.equal(gate.rescue, false);
});

test('R1 keeps the english-mix recast (bench x01), whatever case or edge punctuation the quote carries', () => {
  const said = 'Je voudrais un... how do you say... un croissant, s’il vous plaît.';
  for (const quote of ['how do you say', 'How do you say...', 'how do you say…']) {
    const recast = sampleCoachItem({ kind: 'english-to-french', quote, better: 'comment on dit' });
    assert.deepEqual(gateCorrections(said, [recast], false).coach, [recast], quote);
  }
  // Part of a word is not the word: "allé" is not in "allée".
  assert.equal(gateCorrections('Je suis allée au marché.', [slip('je suis allé', 'je suis allée')], false).coach.length, 0);
});

test('R2 withholds a blocking-error: the first on a beat asks again, a second goes to the rescue', () => {
  const first = gateCorrections("J'habite à Londres", [blocking], false);
  assert.deepEqual(first.coach, []);
  assert.deepEqual(first.withheld, [{ kind: 'blocking-error', quote: blocking.quote, better: blocking.better, rule: 'R2' }]);
  assert.deepEqual([first.askAgain, first.rescue], [true, false]);
  const second = gateCorrections("J'habite à Londres", [blocking], true);
  assert.deepEqual([second.askAgain, second.rescue], [false, true]);
});

test('a turn with nothing said withholds every finding', () => {
  const gate = gateCorrections('', [slip('un café', 'un thé')], false);
  assert.equal(gate.coach.length, 0);
  assert.equal(gate.withheld[0]!.rule, 'R1');
});

test('R4 withholds a textbook-phrasing finding outside the authored spoken-form list and keeps one on it', () => {
  const textbook = (quote: string, better: string) => sampleCoachItem({ kind: 'textbook-phrasing', quote, better, betterWritten: null });
  const backwards = textbook("J'sais pas", 'Je sais pas'); // bench c15: street to textbook
  const offList = textbook('Très bien', 'Super'); // bench a02
  const onList = textbook('Je ne sais pas', "J'sais pas");
  const gate = gateCorrections("J'sais pas. Très bien. Je ne sais pas.", [backwards, offList, onList], false);
  assert.deepEqual(gate.coach, [onList]);
  assert.deepEqual(gate.withheld, [
    { kind: 'textbook-phrasing', quote: "J'sais pas", better: 'Je sais pas', rule: 'R4' },
    { kind: 'textbook-phrasing', quote: 'Très bien', better: 'Super', rule: 'R4' },
  ]);
  assert.deepEqual([gate.askAgain, gate.rescue], [false, false], 'R4 is not a block');
});
