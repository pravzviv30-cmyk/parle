/**
 * What the new Speak draws (stage 6, S3; board Tabs, Speak cells, and the
 * Speak row of HeroCitron and HeroCorail; per-screen.md "Tabs"; bn:111,70).
 * Pure: no React, no React Native. The old tab's models (tutor/speakTabView.ts,
 * tutor/speakView.ts, tutor/orbState.ts) still decide the words; this module
 * decides which state the page is in, its one filled button and its Cloud.
 */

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
 */
export function speakPrimary(state: SpeakState): { kind: 'start' | 'checkAgain'; in: 'lead' } | { kind: 'reloadHistory'; in: 'footer' } | null {
  if (state === 'ready' || state === 'outOfTime') return { kind: 'start', in: 'lead' };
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

export type SpeakSection = 'loading' | 'unread' | 'cafe' | 'away' | 'outOfTime' | 'lead' | 'scenes' | 'lessHelp' | 'talk' | 'tutorAndMinutes';

/** Moved to Profile's Learning group (bn:70); never a Speak section. */
export const SPEAK_MOVED_TILES = ['pronunciation', 'memory', 'howItWorks'] as const;

/** The page, top to bottom. The away card stands where the lead was (board, "tutor cannot connect"). */
export function speakSections(state: SpeakState): SpeakSection[] {
  const below: SpeakSection[] = ['scenes', 'lessHelp', 'talk', 'tutorAndMinutes'];
  if (state === 'loading') return ['loading'];
  if (state === 'unread') return ['unread', 'cafe'];
  if (state === 'offline') return ['away', ...below];
  if (state === 'outOfTime') return ['outOfTime', 'lead', ...below];
  return ['lead', ...below];
}
