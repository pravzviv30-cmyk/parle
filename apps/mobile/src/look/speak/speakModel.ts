/**
 * What the new Speak draws (stage 6, S3; board Tabs, Speak cells, and the
 * Speak row of HeroCitron and HeroCorail; per-screen.md "Tabs"; bn:111,70).
 * Pure: no React, no React Native. The old tab's models (tutor/speakTabView.ts,
 * tutor/speakView.ts, tutor/orbState.ts) still decide the words; this module
 * decides which state the page is in, its one filled button and its Cloud.
 */
import { getMission } from '@luvani/core';

export type SpeakState = 'loading' | 'unread' | 'offline' | 'outOfTime' | 'ready';

/** The lead's line: the length and the minutes note as sentences of their own, then the mode's line. */
export function leadLine({ minutes, uses, helper }: { minutes: string | null; uses: string; helper: string }): string {
  return [minutes === null ? null : `${minutes}.`, `${uses}.`, helper].filter(Boolean).join(' ');
}

/** The old tab's order: an unread or loading history replaces the page; the away card outranks free time used. */
export function speakState(facts: { history: 'loading' | 'ready' | 'unread'; offlineShown: boolean; outOfTime: boolean }): SpeakState {
  if (facts.history !== 'ready') return facts.history;
  if (facts.offlineShown) return 'offline';
  return facts.outOfTime ? 'outOfTime' : 'ready';
}

export type SpeakCloud = { mood: 'speak' | 'oops' | 'calm'; pose: 'sit'; ground: 'sun' | 'surface' } | null;

/** Speak sit on the lead (Hero, Citron); oops sit on the away card; at rest when free time is used; none on a wait (P5). */
export function speakCloud(state: SpeakState): SpeakCloud {
  if (state === 'ready') return { mood: 'speak', pose: 'sit', ground: 'sun' };
  if (state === 'offline') return { mood: 'oops', pose: 'sit', ground: 'sun' };
  if (state === 'outOfTime') return { mood: 'calm', pose: 'sit', ground: 'surface' };
  return null;
}

/**
 * The page's one filled button (P4). Start sits in the lead. When the tutor
 * cannot connect, "Check again" is the filled one and the offline line is
 * quiet (P1, settled at the build). An unread history's retry is filled (P1).
 * With the scene brief (S3b) the lead is tall, so Start is pinned in the
 * footer, in the lower third, rather than pushed off the first screen (R6).
 */
export function speakPrimary(state: SpeakState, briefed = false): { kind: 'start' | 'checkAgain'; in: 'lead' | 'footer' } | { kind: 'reloadHistory'; in: 'footer' } | null {
  if (state === 'ready' || state === 'outOfTime') return { kind: 'start', in: briefed ? 'footer' : 'lead' };
  if (state === 'offline') return { kind: 'checkAgain', in: 'lead' };
  if (state === 'unread') return { kind: 'reloadHistory', in: 'footer' };
  return null;
}

/** Off on Free (bn:111): the row shows only when the plan really opens it. */
export function lessHelpShown(replay: { locked: boolean } | null): boolean {
  return replay !== null && !replay.locked;
}

/** The joined path's mark: a tick when done, the next in sun, ahead plain. */
export function sceneMark(state: 'earned' | 'here' | 'ahead'): 'done' | 'next' | 'ahead' {
  return state === 'earned' ? 'done' : state === 'here' ? 'next' : 'ahead';
}

export type SpeakSection = 'loading' | 'unread' | 'cafe' | 'away' | 'outOfTime' | 'lead' | 'scenes' | 'lessHelp' | 'talk' | 'library' | 'tutorAndMinutes';

/** Moved to Profile's Learning group (bn:70); never a Speak section. */
export const SPEAK_MOVED_TILES = ['pronunciation', 'memory', 'howItWorks'] as const;

/**
 * The page, top to bottom. The away card stands where the lead was (board,
 * "tutor cannot connect"). The library (S3b, Explore's old tab) sits under
 * "Talk about anything"; it needs no history, so an unread history keeps it.
 */
export function speakSections(state: SpeakState): SpeakSection[] {
  const below: SpeakSection[] = ['scenes', 'lessHelp', 'talk', 'library', 'tutorAndMinutes'];
  if (state === 'loading') return ['loading'];
  if (state === 'unread') return ['unread', 'cafe', 'library'];
  if (state === 'offline') return ['away', ...below];
  if (state === 'outOfTime') return ['outOfTime', 'lead', ...below];
  return ['lead', ...below];
}

/** The brief's block labels (S3b, ux-structure "Speak": Hablo's two-block brief). */
export const BRIEF_COPY = { scenario: 'Scenario', goal: 'Goal', lines: 'Lines you’ll need' } as const;

export type SceneBrief = { scenario: string; goal: string; lines: readonly { fr: string; en: string }[] };

const sentence = (words: string) => /[.!?]$/.test(words.trim()) ? words.trim() : `${words.trim()}.`;

/**
 * The recommended scene's brief: who you are and who you talk to, the goal,
 * and up to three lines you will need with their English (the scene's
 * reference lines, the same ones the scene preview plays). Null for a
 * conversation with no scene behind it.
 */
export function sceneBrief(missionId: string | undefined): SceneBrief | null {
  const mission = missionId === undefined ? undefined : getMission(missionId);
  if (mission === undefined) return null;
  return {
    scenario: `${sentence(mission.learnerRole)} With ${mission.tutorPart}.`,
    goal: mission.goalEn,
    lines: mission.referencePhrases.slice(0, 3).map((fr, n) => ({ fr, en: mission.referencePhrasesEn[n] ?? '' })),
  };
}
