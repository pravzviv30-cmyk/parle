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

export function containsWords(text: string, span: string): boolean {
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

/** The lowest confidence among the transcript words that carry `quote`, or null when the quote is not among them (R3). */
export function quoteConfidence(words: readonly { text: string; confidence: number }[], quote: string): number | null {
  const flat = words.flatMap((w) => tokens(w.text, true).map((t) => ({ t, c: w.confidence })));
  const q = tokens(quote, true);
  if (q.length === 0) return null;
  for (let i = 0; i + q.length <= flat.length; i += 1) {
    if (q.every((t, j) => flat[i + j]!.t === t)) return Math.min(...flat.slice(i, i + q.length).map((x) => x.c));
  }
  return null;
}

/**
 * R3's bar: a floor (a finding is dropped when its quote was heard below it) that drops
 * at least 60% of findings whose quote was not said and at most 20% of those whose quote
 * was said. The floor that drops the most unsaid quotes, then the fewest said ones; null if none passes.
 */
export function r3Floor(points: readonly { confidence: number; said: boolean }[]) {
  const notSaid = points.filter((p) => !p.said);
  const said = points.filter((p) => p.said);
  let best: { floor: number; droppedNotSaid: number; notSaid: number; droppedSaid: number; said: number } | null = null;
  for (const floor of [...new Set(points.map((p) => p.confidence))].sort((a, b) => a - b)) {
    const droppedNotSaid = notSaid.filter((p) => p.confidence < floor).length;
    const droppedSaid = said.filter((p) => p.confidence < floor).length;
    if (notSaid.length === 0 || droppedNotSaid < 0.6 * notSaid.length || droppedSaid > 0.2 * said.length) continue;
    if (!best || droppedNotSaid > best.droppedNotSaid || (droppedNotSaid === best.droppedNotSaid && droppedSaid < best.droppedSaid)) {
      best = { floor, droppedNotSaid, notSaid: notSaid.length, droppedSaid, said: said.length };
    }
  }
  return best;
}
