/**
 * What Practice draws in the new look (stage 6, S3; board Tabs, the Practice
 * cells). Every line and every lock is the old tab's model's
 * (practice/practiceTabView.ts); this only picks the state, the one primary,
 * Cloud, and what the board took off. No React here.
 */
import type { CloudItem, CloudMood, CloudPose } from '../cloud/cloudModel.ts';
import { lockSpoken, requiredPlan, unlockPlanName, type LockedFeature } from '../../access/featureAccess.ts';
import type { ExploreTopic } from '../../main/exploreCatalogue.ts';
import { UNREAD } from '../../practice/archive.ts';
import type { SoundLead } from '../../practice/soundLead.ts';
import type { LibraryData } from '../../practice/useLibraryData.ts';
import { TUTOR_OFFLINE } from '../../tutor/gate.ts';
import {
  COMES_UP_TITLE, CONVERSATIONS_TITLE, EMPTY, EMPTY_SUBTITLE, MIX_TITLE, NEWEST, OLDER, PATTERN_FREE, PICK_UP_TITLE,
  PRACTICE_SUBTITLE, PRACTISE_CONVERSATION, PRACTISE_IT, PRACTISE_THIS, SAVED_FIRST, SAVED_PHRASES, SAVED_TEXT,
  SEARCH_NONE, SEARCH_PLACEHOLDER, chosenTopic, conversationCard, isNewLearner, mixCard, packsInTopic, packsMatching,
  patternCard, pickUp, revisitedLines, savedPhrasesLine, thisWeekLine, topicChips,
  type Access, type ErrorPatterns, type PracticeRoute, type TopicChip,
} from '../../practice/practiceTabView.ts';

/** The board's lead button (Tabs, Practice · first screen). The old tab's resume card had no button words. */
export const CONTINUE_PRACTICE = 'Continue practice';
/** Search and topic chips show from this many conversations on the page (bn:113, "past about five"). */
export const SEARCH_FROM = 6;
export const HEAR_SAY = { title: 'Hear, say and compare', detail: 'Free offline practice with your chosen tutor’s recording. Your take is temporary and is not graded.' } as const;
export const CACHED = 'Showing what is saved on this phone. Connect and try again to check for newer conversations.';
export const OLDER_PAGE = 'An older page. Topics apply to this page.';
export const CLOSER_LOOK = 'Some conversations need a closer look';

export type PracticeLookInput = {
  data: LibraryData | null;
  failed: boolean; cached: boolean; olderPage: boolean; hasOlder: boolean;
  access: Access; revisitAllowed: boolean;
  /** Saved conversation text exists on Supabase builds only. */ savedText: boolean;
  patterns: ErrorPatterns | undefined;
  /** The bundled shadowing line, or null when the chosen tutor has none. */ shadowId: string | null;
  tune: SoundLead | null;
  /** The tutor did not take the start (old tab's heldBack). */ refused: boolean;
  topic: ExploreTopic | null; query: string; now: number;
};

type Cloud = { mood: CloudMood; pose: CloudPose; item?: CloudItem };
/** What a tap does; the container maps each to the old tab's own call. */
export type PracticeTap =
  | { kind: 'go'; route: PracticeRoute }
  | { kind: 'through'; feature: LockedFeature; route: PracticeRoute }
  | { kind: 'shadow'; id: string }
  | { kind: 'conversations' };
export type Row = { key: string; title: string; detail?: string; lock: Lock | null; tap: PracticeTap };

export type Lock = { label: string; said: string };
const lockOf = (locked: boolean, feature: LockedFeature): Lock | null =>
  (locked ? { label: unlockPlanName(requiredPlan(feature)), said: lockSpoken(requiredPlan(feature)) } : null);

export type PracticeLook = {
  subtitle: string;
  notice: { title: string | null; body: string; action: string } | null;
  primary: { kind: 'start' | 'resume' | 'retryRead'; label: string; waitingLabel?: string; route?: PracticeRoute } | null;
  primaryIn: 'lead' | 'footer';
  screen:
    | { kind: 'loading' }
    | { kind: 'unread'; title: string; body: string }
    | { kind: 'new'; cloud: Cloud; title: string; body: string; saved: Row; refused: { body: string; offline: Row | null } | null }
    | {
      kind: 'library';
      lead: { eyebrow: string; line: string; cloud: Cloud } | null;
      search: { placeholder: string; chips: TopicChip[]; chosen: ExploreTopic | null } | null;
      none: string | null;
      heading: string; week: string | null; olderNote: string | null;
      newest: {
        title: string; meta: string; state: string | null; revisited: string[]; chips: readonly string[]; more: string | null;
        stepsLabel: string; stepsLock: Lock | null; steps: { key: string; title: string; detail: string; tap: PracticeTap }[];
        rows: Row[];
      } | null;
      older: { key: string; title: string; detail: string; action: string; lock: Lock | null; tap: PracticeTap | null }[];
      closerLook: string | null; olderLink: string | null; newestLink: string | null;
      pattern: { eyebrow: string; title: string; hint: string; practise: string | null; practiseTap: PracticeTap | null;
        cardTap: PracticeTap | null; lock: Lock | null; note: string | null; sun: true; cloud: Cloud } | null;
      list: Row[];
      tune: { lead: SoundLead; sun: boolean } | null;
    };
};

export function practiceLook(i: PracticeLookInput): PracticeLook {
  const { data } = i;
  const notice = data === null ? null
    : i.failed ? { title: UNREAD.title, body: UNREAD.body, action: UNREAD.retry }
    : i.cached ? { title: null, body: CACHED, action: 'Try again' } : null;
  if (data === null) {
    return i.failed
      ? { subtitle: PRACTICE_SUBTITLE, notice: null, primary: { kind: 'retryRead', label: UNREAD.retry }, primaryIn: 'footer', screen: { kind: 'unread', title: UNREAD.title, body: UNREAD.body } }
      : { subtitle: PRACTICE_SUBTITLE, notice: null, primary: null, primaryIn: 'footer', screen: { kind: 'loading' } };
  }
  const phrases: Row = { key: 'phrases', title: SAVED_PHRASES, detail: data.deck.length === 0 ? SAVED_FIRST : savedPhrasesLine(data.deck), lock: null, tap: { kind: 'go', route: { screen: 'Phrasebook' } } };
  const shadow: Row | null = i.shadowId === null ? null : { key: 'shadow', ...HEAR_SAY, lock: null, tap: { kind: 'shadow', id: i.shadowId } };

  if (isNewLearner(data)) {
    return {
      subtitle: EMPTY_SUBTITLE, notice, primaryIn: 'lead',
      // P1: after a refusal the same start is the retry, the one filled button.
      primary: i.refused ? { kind: 'start', label: TUTOR_OFFLINE.retry, waitingLabel: TUTOR_OFFLINE.checking } : { kind: 'start', label: EMPTY.start, waitingLabel: TUTOR_OFFLINE.checking },
      screen: { kind: 'new', cloud: { mood: 'encourage', pose: 'hold', item: 'cup' }, title: EMPTY.title, body: EMPTY.body, saved: phrases,
        refused: i.refused ? { body: TUTOR_OFFLINE.body, offline: shadow } : null },
    };
  }

  const resume = pickUp({ saved: data.session, packs: data.packs, deck: data.deck, bank: data.bank, now: i.now });
  const chosen = chosenTopic(data.page, i.topic);
  const shown = packsMatching(packsInTopic(data.page, chosen), i.query);
  const searching = data.page.length >= SEARCH_FROM || i.query.trim() !== '';
  const cards = shown.map((pack, index) => ({ pack, card: conversationCard({ pack, packs: data.packs, deck: data.deck, bank: data.bank, now: i.now, revisitAllowed: i.revisitAllowed, access: i.access, index }) }));
  const first = cards[0];
  const newest = first === undefined ? null : (() => {
    const c = first.card;
    const rows: Row[] = [];
    if (c.fixes !== null) rows.push({ key: 'fixes', title: c.fixes.title, detail: c.fixes.gloss, lock: lockOf(c.fixes.locked, 'fixes'), tap: { kind: 'go', route: c.fixes.route } });
    if (c.revisit !== null) rows.push({ key: 'revisit', title: c.revisit.label, detail: c.revisit.uses, lock: lockOf(c.revisit.locked, c.revisit.feature), tap: { kind: 'through', feature: c.revisit.feature, route: c.revisit.route } });
    return {
      title: c.title, meta: c.meta, state: first.pack.state === 'ready' ? null : c.summary,
      revisited: c.revisited === null ? [] : revisitedLines(c.revisited), chips: c.kept, more: c.more,
      stepsLabel: PRACTISE_CONVERSATION, stepsLock: c.steps === null ? null : lockOf(c.stepsLocked, 'conversationPractice'),
      steps: (c.steps ?? []).map((s) => ({ key: s.key, title: s.title, detail: s.gloss, tap: { kind: 'go' as const, route: s.route } })),
      rows,
    };
  })();
  // The board's compact row keeps "Practise it" only; "Talk again" lives on the newest card (bn:114).
  const older = cards.slice(1).map(({ card: c }) => ({
    key: c.id, title: c.title, detail: c.meta, action: PRACTISE_IT,
    lock: c.practiseIt === null ? null : lockOf(c.practiseIt.locked, c.practiseIt.feature),
    tap: c.practiseIt === null ? null : { kind: 'through' as const, feature: c.practiseIt.feature, route: c.practiseIt.route },
  }));

  const p = patternCard({ patterns: i.patterns, packs: data.packs, bank: data.bank, access: i.access });
  const pattern = p === null ? null : {
    eyebrow: COMES_UP_TITLE, title: p.row.title, hint: p.row.hint,
    practise: p.row.practise === null ? null : PRACTISE_THIS,
    practiseTap: p.row.practise === null ? null : { kind: 'through' as const, feature: 'fixes' as const, route: p.row.practise },
    cardTap: p.fixes === null ? null : { kind: 'go' as const, route: p.fixes },
    lock: lockOf(p.row.locked, 'fixes'),
    // Code fact (bn:121): "Free" beside a Core lock contradicts it. The lock is kept; the line is said only when open.
    note: p.row.locked ? null : PATTERN_FREE,
    sun: true as const, cloud: { mood: 'curious' as const, pose: 'perch' as const },
  };
  const mix = mixCard({ deck: data.deck, bank: data.bank, topics: data.topics, now: i.now, access: i.access });
  const list: Row[] = [
    ...(mix === null ? [] : [{ key: 'mix', title: MIX_TITLE, detail: mix.line, lock: lockOf(mix.locked, mix.feature), tap: { kind: 'through' as const, feature: mix.feature, route: mix.route } }]),
    phrases,
    ...(i.savedText ? [{ key: 'text', title: SAVED_TEXT.title, detail: SAVED_TEXT.gloss, lock: null, tap: { kind: 'go' as const, route: { screen: 'SavedConversationText' as const } } }] : []),
    ...(shadow === null ? [] : [shadow]),
  ];

  return {
    subtitle: PRACTICE_SUBTITLE, notice, primaryIn: resume === null ? 'footer' : 'lead',
    primary: resume === null ? null : { kind: 'resume', label: CONTINUE_PRACTICE, route: resume.route },
    screen: {
      kind: 'library',
      lead: resume === null ? null : { eyebrow: PICK_UP_TITLE, line: resume.line, cloud: { mood: 'wink', pose: 'walk' } },
      search: searching ? { placeholder: SEARCH_PLACEHOLDER, chips: topicChips(data.page), chosen } : null,
      none: shown.length === 0 && i.query.trim() !== '' ? SEARCH_NONE : null,
      heading: CONVERSATIONS_TITLE, week: thisWeekLine(data.page, i.now), olderNote: i.olderPage ? OLDER_PAGE : null,
      newest, older,
      closerLook: data.unavailable.length > 0 ? CLOSER_LOOK : null,
      olderLink: i.hasOlder ? OLDER : null, newestLink: i.olderPage ? NEWEST : null,
      pattern, list,
      // Only one takes the sun: the pattern when it shows.
      tune: i.tune === null ? null : { lead: i.tune, sun: pattern === null },
    },
  };
}
