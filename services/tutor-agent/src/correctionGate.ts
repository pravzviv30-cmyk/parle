/**
 * The correction gate (F1337, `LUVANI_CORRECTION_GATE`). Pure and synchronous:
 * it runs on the turn path, so it makes no call and awaits nothing. The bench
 * imports it, so it stays free of the SDK.
 *
 * R1: a finding survives only if its quote is in the words the brain was given.
 * R2: a blocking-error is never a correction. The first on a beat asks again
 * (the model's own in-character reply), a second on the same beat rescues.
 * R4: a textbook-phrasing finding off the authored spoken-form list is
 * withheld (F1354, founder 2026-11-30). It is not a block.
 * A withheld finding is not shown, said, kept for the recap or written to the
 * profile; the caller filters `turn.coach` with `coach` before integrating.
 */

import { correctionSourceMatches } from '@luvani/core';
import { onSpokenList, type CoachItem, type CoachKind } from '@luvani/brain';

export type WithheldFinding = { kind: CoachKind; quote: string; better: string; rule: 'R1' | 'R2' | 'R4' };

/**
 * Case, curly apostrophes and the model's edge punctuation are not evidence
 * either way: "How do you say..." quotes "how do you say" (bench x01).
 */
function fold(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
}

function quoteSaid(said: string, item: CoachItem): boolean {
  const quote = fold(item.quote).replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '');
  return correctionSourceMatches(fold(said), quote, fold(item.better));
}

export function gateCorrections(
  said: string,
  coach: readonly CoachItem[],
  askedAgainThisBeat: boolean,
): { coach: CoachItem[]; withheld: WithheldFinding[]; askAgain: boolean; rescue: boolean } {
  const kept: CoachItem[] = [];
  const withheld: WithheldFinding[] = [];
  let blocked = false;
  for (const item of coach) {
    const rule = item.kind === 'blocking-error' ? 'R2'
      : !quoteSaid(said, item) ? 'R1'
      : item.kind === 'textbook-phrasing' && !onSpokenList(item) ? 'R4'
      : null;
    if (rule === 'R2') blocked = true;
    if (rule === null) kept.push(item);
    else withheld.push({ kind: item.kind, quote: item.quote, better: item.better, rule });
  }
  return { coach: kept, withheld, askAgain: blocked && !askedAgainThisBeat, rescue: blocked && askedAgainThisBeat };
}

/** The tutor owns the miss: an ask-again never asks for a repeat, volume or pace, nor remarks on the pace. */
export function asksToRepeat(reply: string): boolean {
  return /r[ée]p[ée]t|\bredi[st]|\bredire\b|encore une fois|plus fort|plus lentement|moins vite|lentement|doucement|tranquille|\barticul|plus clairement|prends? ton temps|prenez votre temps|\brepeat|say (that|it) again|louder|speak up|slow(ly)? down|more clearly|take your time|\bpace\b/i.test(reply);
}
