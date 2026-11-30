import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { minWer, normalise, normaliseLoose, overlapsSpan, quoteConfidence, r3Floor, spanOutcome, wer } from './metrics.ts';

describe('bench normalise', () => {
  test('lowercases, unifies apostrophes, strips punctuation and collapses spaces', () => {
    assert.equal(normalise('  Je voudrais un café,   s’il vous plaît. '), "je voudrais un café s' il vous plaît");
  });
  test('splits hyphens and keeps the elided form apart from the full one', () => {
    assert.equal(normalise("Qu'est-ce que J’ai"), "qu' est ce que j' ai");
    assert.notEqual(normalise('je ai'), normalise("j'ai"));
  });
  test('the loose variant also drops accents', () => {
    assert.equal(normaliseLoose('Je suis allé à Noël'), 'je suis alle a noel');
  });
});

describe('bench wer', () => {
  test('counts substitutions, insertions and deletions over the reference length', () => {
    assert.equal(wer('un baguette', 'un baguette'), 0);
    assert.equal(wer('je voudrais un baguette', 'je voudrais une baguette'), 0.25);
    assert.equal(wer('a b c d', 'a c d e f'), 0.75);
  });
  test('an empty hypothesis is a full miss, and punctuation is not an error', () => {
    assert.equal(wer('bonjour madame', ''), 1);
    assert.equal(wer('Bonjour, madame !', 'bonjour madame'), 0);
  });
  test('min over alternates picks the closest reading', () => {
    assert.equal(minWer(['je sais pas', 'chais pas'], 'chais pas'), 0);
  });
});

describe('bench span outcome', () => {
  test('kept when the learner error survives transcription', () => {
    assert.equal(spanOutcome("J'ai allé au supermarché.", "j'ai allé", 'je suis allé'), 'kept');
  });
  test('fixed when the recogniser silently corrected it', () => {
    assert.equal(spanOutcome('Je suis allé au supermarché.', "j'ai allé", 'je suis allé'), 'fixed');
  });
  test('lost when neither form is there', () => {
    assert.equal(spanOutcome('Je vais au supermarché.', "j'ai allé", 'je suis allé'), 'lost');
  });
  test('matches whole words only, ignoring accents', () => {
    assert.equal(spanOutcome('Je voudrais une baguette', 'un baguette', 'une baguette'), 'fixed');
    assert.equal(spanOutcome('je suis alle au marche', "j'ai allé", 'je suis allé'), 'fixed');
  });
});

describe('bench finding overlap', () => {
  test('a finding quoting the error span, or part of it, overlaps', () => {
    assert.equal(overlapsSpan('un baguette', 'un baguette'), true);
    assert.equal(overlapsSpan("Je voudrais un baguette, s'il vous plaît", 'un baguette'), true);
    assert.equal(overlapsSpan('baguette', 'un baguette'), true);
  });
  test('a finding elsewhere in the line does not', () => {
    assert.equal(overlapsSpan("s'il vous plaît", 'un baguette'), false);
    assert.equal(overlapsSpan('un', 'un baguette'), false);
  });
});

describe('bench R3 measurement (F1350 candidate)', () => {
  test('the lowest word confidence inside the quote, found in the transcript words, or null when the quote is not there', () => {
    const words = [{ text: 'Je', confidence: 0.99 }, { text: 'prends', confidence: 0.7 }, { text: 'le', confidence: 0.4 }, { text: 'voiture.', confidence: 0.9 }];
    assert.equal(quoteConfidence(words, 'le voiture'), 0.4);
    assert.equal(quoteConfidence(words, 'Je prends'), 0.7);
    assert.equal(quoteConfidence([{ text: "J'ai", confidence: 0.5 }, { text: 'faim', confidence: 0.9 }], 'ai faim'), 0.5);
    assert.equal(quoteConfidence(words, 'la voiture'), null);
  });
  test('a floor drops findings heard below it; the best drops at least 60% of unsaid quotes and at most 20% of said ones, else none', () => {
    const points = [
      { confidence: 0.3, said: false }, { confidence: 0.5, said: false }, { confidence: 0.9, said: false },
      { confidence: 0.6, said: true }, { confidence: 0.95, said: true }, { confidence: 0.97, said: true },
    ];
    assert.deepEqual(r3Floor(points), { floor: 0.6, droppedNotSaid: 2, notSaid: 3, droppedSaid: 0, said: 3 });
    assert.equal(r3Floor([{ confidence: 0.9, said: false }, { confidence: 0.5, said: true }]), null);
    assert.equal(r3Floor([]), null);
  });
});
