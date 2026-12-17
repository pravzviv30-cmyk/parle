/**
 * What the new Explore draws (stage 6, S3; board Tabs, Explore cells;
 * per-screen.md "Tabs"; build-notes bn:64,108-110,160-161). Pure: no React,
 * no React Native. The old tab's models (main/exploreView.ts,
 * main/exploreArt.ts) still decide what a filter keeps and what a row says;
 * this module decides which state the page is in and what the board changed.
 */
import { furtherBadge } from '../../main/exploreArt.ts';

export type ExploreState = 'browse' | 'results' | 'nothing';

export type ExploreCloud = { mood: 'idle' | 'curious'; pose: 'perch' | 'sit'; ground: 'sun' | 'ground' } | null;

export const SEARCH_LABEL = 'Search';
export const SEARCH_PLACEHOLDER = 'Search topics, situations or French';
export const NEXT_TITLE = 'For your next conversation';
export const TOPICS_TITLE = 'French for real life';
export const SITUATIONS_TITLE = 'Situations for you';
export const RESULTS_TITLE = 'Search results';
export const COLLECTIONS_TITLE = 'Collections';
export const WORDS_TITLE = 'Words and phrases';
export const PRACTICE_TITLE = 'A little practice';
export const FURTHER_TITLE = 'Take the conversation further';
export const PREPARE_TITLE = 'Prepare for something real';
export const NO_SITUATION = 'No situation matches yet. Try another word, or clear the filters.';
export const NO_PHRASE = 'No phrases match yet. Try another word or browse a topic.';
export const SEED_LINE = 'Start your own conversation with your tutor and change direction as you go.';
export const TUTOR_FAILED = 'Your tutor could not connect. Browse the activities here or try Speak again.';
export const MORE_SITUATIONS = 'Show more situations';
export const MORE_PHRASES = 'Show more phrases';

export function nextLine(tutorName: string): string {
  return `Live with ${tutorName}, picked for you`;
}

export function prepareLine(tutorName: string): string {
  return `Tell ${tutorName} what’s coming up`;
}

/**
 * Which state the page is in. Browsing has nothing typed, no topic and no
 * filter; narrowing with nothing found is the "nothing found" board cell.
 */
export function exploreState(facts: { searching: boolean; narrowing: boolean; nothingFound: boolean }): ExploreState {
  if (!facts.narrowing) return 'browse';
  return facts.nothingFound ? 'nothing' : 'results';
}

/** Cloud perches on the sun next-conversation card while browsing; sits curious when nothing is found. */
export function exploreCloud(state: ExploreState): ExploreCloud {
  if (state === 'browse') return { mood: 'idle', pose: 'perch', ground: 'ground' };
  if (state === 'nothing') return { mood: 'curious', pose: 'sit', ground: 'ground' };
  return null;
}

/** Explore has no filled button, on purpose (bn:64, P4): its first action would be the Max-only Prepare. */
export function explorePrimary(_state: ExploreState): null {
  return null;
}

/** The filters live behind search (bn:160): shown once the learner types, picks a topic or already holds a filter. */
export function filtersShown(facts: { searching: boolean; narrowing: boolean }): boolean {
  return facts.searching || facts.narrowing;
}

/** The clear link's words, as the old tab has them. */
export function clearLabel(searching: boolean): string {
  return searching ? 'Clear search and filters' : 'Clear filters';
}

/** Topic tiles alternate tint and white (bn:108). */
export const TOPIC_TONES = ['quiet', 'surface', 'surface', 'quiet'] as const;

/** "A little practice" tiles take an icon each (bn:110), by door. */
export type PracticeIcon = 'sound' | 'hear' | 'keep' | 'start';
export function practiceIcon(key: string): PracticeIcon {
  if (key === 'hear-and-practise') return 'hear';
  if (key === 'connect-your-ideas') return 'keep';
  if (key === 'guided-situations') return 'start';
  return 'sound';
}

/** The further list as the board ends it: "Find your words" is off (bn:110). */
export const FURTHER_SHOWN = ['plans-change', 'tell-it-your-way'] as const;

/**
 * A further row's badge. A plan-only collection keeps its lock ("Core"); a
 * free sample loses its pill (bn:110, "When plans change" lost "Free sample").
 */
export function furtherPill(note: string | null): string | null {
  return furtherBadge(note)?.kind === 'lock' ? 'Core' : null;
}

/** Prepare is one row at the end of the further list, locked to Max on a plan without it (bn:64,110). */
/** What a screen reader hears for a locked row, from the plan name its badge shows: lockSpoken's words. */
export function lockSpokenFor(planName: string): string {
  return `Locked. Part of ${planName}.`;
}

export function prepareRow(tutorName: string, locked: boolean): { title: string; detail: string; pill: string | null } {
  return { title: PREPARE_TITLE, detail: prepareLine(tutorName), pill: locked ? 'Max' : null };
}

/**
 * Four tabs (stage 6 S3b, change 5, founder 2026-12-15): Explore is Speak's
 * library. The route keeps its name for links; the page is called Library
 * and its back returns to Speak, the tab it belongs to.
 */
export const LIBRARY_COPY = {
  title: 'Library',
  back: 'Tutor',
  heading: 'Library',
  search: 'Search the library',
  searchDetail: 'Scenes, topics and French for real life',
  prepare: 'Something coming up?',
} as const;

export type LibraryRow = { key: 'search' | 'prepare'; title: string; detail: string; pill: string | null; route: { screen: string; params?: object } };

/** Speak's library rows: the way into the library, then Prepare with its Max lock (the same lock as the further list's row). */
export function libraryRows(tutorName: string, prepareLocked: boolean): LibraryRow[] {
  return [
    { key: 'search', title: LIBRARY_COPY.search, detail: LIBRARY_COPY.searchDetail, pill: null, route: { screen: 'Explore' } },
    { key: 'prepare', title: LIBRARY_COPY.prepare, detail: prepareLine(tutorName), pill: prepareRow(tutorName, prepareLocked).pill, route: { screen: 'RealMoment', params: {} } },
  ];
}
