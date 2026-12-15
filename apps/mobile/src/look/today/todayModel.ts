/**
 * Today in the new look (stage 6 S3, board Today.dc.html and the Today row of
 * HeroCitron/HeroCorail): which state the screen is in, what the lead says,
 * the one filled button, Cloud's mood and pose, the week in one line, "After
 * this" and Today's three. Pure: no React, no React Native. The container
 * (`TodayView`) reads the same models the old tab reads (`home/todayView.ts`,
 * `practice/nextTask.ts`, the game layer) and hands the facts in.
 */
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

/** The board's words, and the old tab's where the board kept them (copy-batch3.md B). */
export const TODAY_LOOK_COPY = {
  nextUp: 'Next up',
  welcomeBack: 'Welcome back',
  resume: 'Pick up where you left off',
  day1: 'Day 1 starts here',
  tomorrow: 'À demain.',
  doneUnread: 'Today, done.',
  afterThis: 'After this',
  three: 'Today’s three',
  todaysPhrase: 'Today’s phrase',
  sayPhrase: 'Say today’s phrase',
  failedTitle: 'Your next scene could not be loaded.',
  failedBody: 'We could not check your saved work. Today’s phrase is available on this phone while we try again.',
  retry: 'Try loading my scenes again',
  phrase: 'Practise today’s phrase',
  offlineTitle: 'Something you can do now',
  cafeLine: 'A Starter line: hear and try a first order. Works without a connection.',
  pastStarter: 'Your next scene comes back when you’re online. Today’s phrase and review below work without a connection.',
  tryLine: 'Try this line',
  checkAgain: 'Check again',
  checking: 'Checking',
  freeReady: 'Your next free conversation is ready',
  untilThen: 'Until then, practise offline.',
  keeps: 'Your phrases, recaps and progress stay yours.',
  cafe: 'Try the offline café line',
  plans: 'See the plans',
  exploreTitle: 'Something new',
  exploreBody: 'Your next scene isn’t ready yet. Explore has scenes and topics you can start now.',
  openExplore: 'Open Explore',
  fixLabel: 'One fix to try',
  weekdays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
} as const;
const C = TODAY_LOOK_COPY;

export type TodayLeadKind = 'loading' | 'plans' | 'lapsed' | 'outOfTime' | 'starter' | 'local' | 'scene' | 'explore' | 'fix';
export type TodayAction = 'start' | 'startAlt' | 'retry' | 'phrase' | 'cafe' | 'review' | 'plans' | 'recheck' | 'explore' | 'fix' | 'streak' | 'profile';
export type TodayState = 'first-day' | 'gap' | 'day' | 'done' | 'loading' | 'failed' | 'offline' | 'free-used' | 'held' | 'explore' | 'fix' | 'starter';
export type TodayButton = { label: string; action: TodayAction };
export type TodayCloud = { mood: CloudMood; pose: CloudPose } | null;

export interface TodayInput {
  read: 'loading' | 'failed' | 'ready';
  lead: TodayLeadKind;
  /** The scene lead: its own label (resume, goal) or null, the title, the time line. */
  scene: { label: string | null; title: string; titleLang?: 'fr'; line: string } | null;
  /** The Start's words (`useSceneStart`), the other mode, and the tutor's answer when it could not start. */
  start: { label: string; alt: string; held: string | null };
  fix: { title: string; line: string; action: string } | null;
  offline: { notice: string; checking: boolean };
  /** Free plan out of time: when the next free conversation is ready, or the untimed words. */
  free: { when: string | null; message: string };
  held: { title: string; message: string; plans: boolean } | null;
  streak: { lifetimeDays: number; current: number; practisedToday: boolean } | null;
  goal: { minutes: number; target: number | null; met: boolean } | null;
  /** This week, Monday first: practised or not. */
  week: readonly boolean[];
  todayIndex: number;
  savedToday: number | null;
  review: { title: string; phrases: readonly string[] } | null;
  phrase: { fr: string };
  /** The bundled café line is offered (at Starter). */
  cafe: boolean;
  quests: { done: number; rows: readonly { id: string; title: string; trailing: string; complete: boolean }[] } | null;
}

export interface TodayLead {
  /** lead: the sun lead card; card: a surface card; blocks: loading; starter: the starter's own card. */
  kind: 'lead' | 'card' | 'blocks' | 'starter';
  label: string | null;
  title: string | null;
  titleLang?: 'fr';
  /** Free time used: the day and time on a sun pill under the title. */
  when: string | null;
  lines: string[];
  closing: string | null;
  quiet: TodayButton | null;
  link: TodayButton | null;
}

export interface TodayScreen {
  state: TodayState;
  cloud: TodayCloud;
  lead: TodayLead;
  primary: TodayButton | null;
  primaryIn: 'lead' | 'footer';
  week: { days: { letter: string; on: boolean; today: boolean }[]; left: string; right: string | null } | null;
  after: { label: string; title: string; chips: string[]; action: TodayAction } | null;
  three: { title: string; count: string; rows: NonNullable<TodayInput["quests"]>["rows"] } | null;
  threeCloud: TodayCloud;
}

const CLOUD: Record<TodayState, TodayCloud> = {
  'first-day': { mood: 'wave', pose: 'stand' },
  gap: { mood: 'wow', pose: 'walk' },
  day: { mood: 'idle', pose: 'sit' },
  done: { mood: 'proud', pose: 'sit' },
  loading: null,
  failed: { mood: 'oops', pose: 'sit' },
  offline: { mood: 'calm', pose: 'sit' },
  'free-used': { mood: 'encourage', pose: 'stand' },
  // Undrawn: held is free time used's moment on a paid plan; the rest keep the normal day's Cloud.
  held: { mood: 'encourage', pose: 'stand' },
  explore: { mood: 'idle', pose: 'sit' },
  fix: { mood: 'idle', pose: 'sit' },
  starter: null,
};

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function stateOf(i: TodayInput): TodayState {
  if (i.read === 'loading' || i.lead === 'loading') return 'loading';
  if (i.read === 'failed') return 'failed';
  const finished = i.goal?.met === true;
  if (finished && (i.lead === 'scene' || i.lead === 'explore' || i.lead === 'fix')) return 'done';
  if (i.lead === 'local') return 'offline';
  if (i.lead === 'plans') return 'free-used';
  if ((i.lead === 'outOfTime' || i.lead === 'lapsed') && i.held !== null) return 'held';
  if (i.lead === 'explore' || (i.lead === 'scene' && i.scene === null)) return 'explore';
  if (i.lead === 'fix' && i.fix !== null) return 'fix';
  if (i.lead === 'starter') return 'starter';
  if (i.streak !== null && i.streak.lifetimeDays === 0) return 'first-day';
  if (i.streak !== null && i.streak.current === 0 && !i.streak.practisedToday) return 'gap';
  return 'day';
}

/** Practice that needs no minutes: the café line at Starter, else Review when it deals, else today's phrase. */
function offlinePractice(i: TodayInput): TodayButton {
  if (i.cafe) return { label: C.cafe, action: 'cafe' };
  if (i.review !== null) return { label: i.review.title, action: 'review' };
  return { label: C.phrase, action: 'phrase' };
}

function weekLine(i: TodayInput, state: TodayState): TodayScreen['week'] {
  if (i.streak === null) return null;
  const days = C.weekdays.map((letter, n) => ({ letter, on: i.week[n] === true, today: n === i.todayIndex }));
  if (state === 'first-day') return { days, left: C.day1, right: null };
  if (state === 'gap') return { days, left: `${i.streak.lifetimeDays} ${plural(i.streak.lifetimeDays, 'practice day', 'practice days')} so far`, right: null };
  const count = i.week.filter(Boolean).length;
  const right = i.goal === null ? null : i.goal.target !== null ? `${i.goal.minutes} of ${i.goal.target} min` : `${i.goal.minutes} min today`;
  return { days, left: `${count} of 7 days`, right };
}

const empty = (kind: TodayLead['kind']): TodayLead => ({ kind, label: null, title: null, when: null, lines: [], closing: null, quiet: null, link: null });

export function todayScreen(i: TodayInput): TodayScreen {
  const state = stateOf(i);
  let lead = empty('card');
  let primary: TodayButton | null = null;
  let primaryIn: 'lead' | 'footer' = 'footer';
  if (state === 'loading') lead = empty('blocks');
  else if (state === 'failed') {
    lead = { ...lead, title: C.failedTitle, lines: [C.failedBody], quiet: { label: C.phrase, action: 'phrase' } };
    primary = { label: C.retry, action: 'retry' };
  } else if (state === 'done') {
    const m = i.goal?.minutes ?? 0;
    const saved = i.savedToday ?? 0;
    lead = { ...empty('lead'), title: m >= 1 ? `${m} ${plural(m, 'minute', 'minutes')} of French.` : C.doneUnread,
      lines: saved > 0 ? [`You saved ${saved} new ${plural(saved, 'phrase', 'phrases')}.`] : [], closing: C.tomorrow,
      quiet: i.review !== null ? { label: i.review.title, action: 'review' } : { label: C.sayPhrase, action: 'phrase' } };
  } else if (state === 'offline') {
    lead = { ...lead, label: C.offlineTitle, lines: [i.offline.notice, i.cafe ? C.cafeLine : C.pastStarter],
      quiet: { label: i.offline.checking ? C.checking : C.checkAgain, action: 'recheck' } };
    primary = i.cafe ? { label: C.tryLine, action: 'cafe' } : null;
  } else if (state === 'free-used') {
    lead = { ...lead, title: i.free.when !== null ? C.freeReady : null, when: i.free.when,
      lines: i.free.when !== null ? [C.untilThen, C.keeps] : [i.free.message, C.keeps], link: { label: C.plans, action: 'plans' } };
    primary = offlinePractice(i);
  } else if (state === 'held' && i.held !== null) {
    lead = { ...lead, title: i.held.title, lines: [i.held.message], link: i.held.plans ? { label: C.plans, action: 'plans' } : null };
    primary = offlinePractice(i);
  } else if (state === 'explore') {
    lead = { ...lead, title: C.exploreTitle, lines: [C.exploreBody] };
    primary = { label: C.openExplore, action: 'explore' };
  } else if (state === 'fix' && i.fix !== null) {
    lead = { ...lead, label: C.fixLabel, title: i.fix.title, lines: [i.fix.line] };
    primary = { label: i.fix.action, action: 'fix' };
  } else if (state === 'starter') lead = empty('starter');
  else if (i.scene !== null) {
    const label = i.scene.label ?? (state === 'gap' ? C.welcomeBack : C.nextUp);
    lead = { ...empty('lead'), label, title: i.scene.title, titleLang: i.scene.titleLang, lines: [i.scene.line, ...(i.start.held !== null ? [i.start.held] : [])],
      quiet: { label: i.start.alt, action: 'startAlt' } };
    primary = { label: i.start.label, action: 'start' };
    primaryIn = 'lead';
  }

  const calm = state === 'loading' || state === 'failed';
  const taken = new Set([primary?.action, lead.quiet?.action, lead.link?.action]);
  let after: TodayScreen['after'] = null;
  if (!calm && state !== 'done' && state !== 'starter') {
    const review = i.review !== null && !taken.has('review') ? { label: C.afterThis, title: i.review.title, chips: i.review.phrases.slice(0, 3), action: 'review' as const } : null;
    after = review ?? (taken.has('phrase') ? null : { label: C.afterThis, title: C.todaysPhrase, chips: [i.phrase.fr], action: 'phrase' });
  }
  const three = calm || i.quests === null ? null : { title: C.three, count: `${i.quests.done} of 3 done`, rows: i.quests.rows };
  return {
    state, cloud: CLOUD[state], lead, primary, primaryIn,
    week: calm ? null : weekLine(i, state),
    after, three, threeCloud: three === null ? null : { mood: 'curious', pose: 'peek' },
  };
}
