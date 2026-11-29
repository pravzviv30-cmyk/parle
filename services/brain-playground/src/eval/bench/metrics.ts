/**
 * Accuracy bench metrics: pure text comparisons, no network.
 *
 * `normalise` keeps accents and splits after an apostrophe, so "je ai" and
 * "j'ai" stay different words (the elision lines depend on it). `normaliseLoose`
 * also drops accents, because recognisers disagree about diacritics.
 */

export type SpanOutcome = 'kept' | 'fixed' | 'lost';

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘ʼ`´]/g, "'")
    .replace(/'/g, "' ")
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normaliseLoose(text: string): string {
  return normalise(text).normalize('NFD').replace(/\p{M}/gu, '');
}

function tokens(text: string, loose: boolean): string[] {
  const line = loose ? normaliseLoose(text) : normalise(text);
  return line === '' ? [] : line.split(' ');
}

/** Word error rate of `hypothesis` against `reference`. */
export function wer(reference: string, hypothesis: string, loose = false): number {
  const ref = tokens(reference, loose);
  const hyp = tokens(hypothesis, loose);
  if (ref.length === 0) return hyp.length === 0 ? 0 : 1;
  let prev = Array.from({ length: hyp.length + 1 }, (_, j) => j);
  for (let i = 1; i <= ref.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= hyp.length; j += 1) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (ref[i - 1] === hyp[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[hyp.length]! / ref.length;
}

export function minWer(references: readonly string[], hypothesis: string, loose = false): number {
  return Math.min(...references.map((ref) => wer(ref, hypothesis, loose)));
}

function containsWords(text: string, span: string): boolean {
  const s = normaliseLoose(span);
  return s !== '' && ` ${normaliseLoose(text)} `.includes(` ${s} `);
}

/** Did the transcript keep the learner's mistake, silently fix it, or lose both? */
export function spanOutcome(transcript: string, errorSpan: string, fixedSpan: string | null): SpanOutcome {
  if (containsWords(transcript, errorSpan)) return 'kept';
  if (fixedSpan !== null && containsWords(transcript, fixedSpan)) return 'fixed';
  return 'lost';
}

const FUNCTION_WORDS = new Set(
  "le la les l' un une des de du d' a au aux en et je j' tu il elle on nous vous ils elles me m' te t' se s' ne n' pas que qu' ce c' y".split(' '),
);

/**
 * Does a finding's quote point at the error span? It does when the quote holds
 * the whole span, or shares one of its meaning words. A shared function word
 * alone ("un" of "un baguette") is not enough.
 */
export function overlapsSpan(quote: string, errorSpan: string): boolean {
  if (containsWords(quote, errorSpan)) return true;
  const quoted = new Set(tokens(quote, true));
  return tokens(errorSpan, true).some((w) => !FUNCTION_WORDS.has(w) && quoted.has(w));
}
