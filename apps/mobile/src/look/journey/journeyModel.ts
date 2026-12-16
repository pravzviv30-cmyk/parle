/**
 * Journey in the new look (stage 6 S3, You.dc.html, the Journey cells): which
 * state the page is in, Cloud per state, and how the locked sections fold.
 * The sections and their words are `journey/journeyView.ts`'s; this decides
 * only what is drawn where. Pure: no React, no React Native.
 */
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export type JourneySectionKey = 'yourFrench' | 'progress' | 'canDo' | 'thenNow' | 'help' | 'sounds' | 'week';
/** One section as journeyView builds it: open, or locked with its teaser line and the plan that opens it. */
export type JourneySection = { key: JourneySectionKey; locked: boolean; teaser: string | null; feature: string; plan: string };
export type JourneyState = 'loading' | 'unread' | 'new' | 'ready';
export type JourneyCloud = { mood: CloudMood; pose: CloudPose } | null;

/** Where the ready page draws each block, top to bottom (S6, change 7). */
export type JourneySlot = JourneySectionKey | 'band' | 'stages' | 'locked';
export type MissionPlace = 'cafe' | 'friends' | 'home' | 'street' | 'market' | 'hotel';

export const JOURNEY_LOOK_COPY = {
  withPlan: (plan: string) => `With ${plan}`,
  /** The can-dos' situation headings (S6, change 7). New lines, shown to the founder in S9. */
  situation: {
    cafe: 'At the café', hotel: 'At the hotel', market: 'At the market', street: 'Out and about', home: 'At home', friends: 'With friends',
  } satisfies Record<MissionPlace, string>,
  otherScenes: 'Other scenes',
} as const;

/** The blocks that can lead: what you can now say, then your first try next to your best. */
const LEADS: readonly JourneySectionKey[] = ['canDo', 'thenNow'];
/** Everything else, in the old tab's order, after the smaller band. */
const REST: readonly JourneySlot[] = ['yourFrench', 'progress', 'stages', 'locked', 'sounds', 'week'];

/**
 * The adopted change 7: what you can now say leads, then Then and now; level,
 * XP and streak follow, smaller, with the weekly line. Nothing locked leads: on
 * Free, Your French leads and the "With {plan}" card waits after what is open.
 */
function orderOf(open: ReadonlySet<JourneySectionKey>, hasLocked: boolean): JourneySlot[] {
  const leads = LEADS.filter((k) => open.has(k));
  const head: JourneySlot[] = leads.length > 0 ? [...leads, 'band'] : open.has('yourFrench') ? ['yourFrench', 'band'] : ['band'];
  return [...head, ...REST.filter((k) => !head.includes(k) && (k === 'stages' || (k === 'locked' ? hasLocked : open.has(k as JourneySectionKey))))];
}

/** One situation's can-dos. */
export type CanDoGroup<R> = { place: MissionPlace | null; heading: string; earned: number; rows: R[] };

/**
 * The can-dos grouped by situation (S6, change 7): groups in the order their
 * first can-do arrives (the spine's), earned on your own first inside each,
 * groups holding an earned can-do before the rest; an unknown place goes last
 * under "Other scenes".
 */
export function canDoGroups<R extends { missionId: string; mark: 'earned' | 'helped' | 'none' }>(rows: readonly R[], placeOf: (missionId: string) => MissionPlace | undefined): CanDoGroup<R>[] {
  const groups: CanDoGroup<R>[] = [];
  for (const row of rows) {
    const place = placeOf(row.missionId) ?? null;
    let group = groups.find((g) => g.place === place);
    if (!group) groups.push(group = { place, heading: place === null ? JOURNEY_LOOK_COPY.otherScenes : JOURNEY_LOOK_COPY.situation[place], earned: 0, rows: [] });
    group.rows.push(row);
    if (row.mark === 'earned') group.earned += 1;
  }
  for (const g of groups) g.rows.sort((a, b) => Number(b.mark === 'earned') - Number(a.mark === 'earned'));
  const rank = (g: CanDoGroup<R>) => (g.place === null ? 2 : g.earned > 0 ? 0 : 1);
  return groups.sort((a, b) => rank(a) - rank(b));
}

export interface JourneyScreen {
  state: JourneyState;
  /** In the band (proud walk, small) or the new learner's card (wave walk). */
  cloud: JourneyCloud;
  /** At the end of the page, after the tiles. */
  endCloud: JourneyCloud;
  /** Open sections, in the old tab's order. "Help you needed" is off (bn:117). */
  open: JourneySectionKey[];
  /** The ready page's blocks, top to bottom (S6, change 7); empty in every other state. */
  order: JourneySlot[];
  /** The locked sections as one card per plan: one badge, the teaser lines ticked (bn:116). */
  locked: { title: string; plan: string; feature: string; lines: string[] }[];
}

export function journeyScreen(input: { read: 'loading' | 'unread' | 'ready'; empty: boolean; sections: readonly JourneySection[] }): JourneyScreen {
  const none = { cloud: null, endCloud: null, open: [], order: [], locked: [] };
  if (input.read === 'loading') return { state: 'loading', ...none };
  if (input.read === 'unread') return { state: 'unread', ...none };
  if (input.empty) return { state: 'new', ...none, cloud: { mood: 'wave', pose: 'walk' } };
  const shown = input.sections.filter((s) => s.key !== 'help');
  const locked: JourneyScreen['locked'] = [];
  for (const s of shown) {
    if (!s.locked || s.teaser === null) continue;
    const group = locked.find((g) => g.plan === s.plan);
    if (group) group.lines.push(s.teaser);
    else locked.push({ title: JOURNEY_LOOK_COPY.withPlan(s.plan), plan: s.plan, feature: s.feature, lines: [s.teaser] });
  }
  const open = [...new Set(shown.filter((s) => !s.locked).map((s) => s.key))];
  return {
    state: 'ready', cloud: { mood: 'proud', pose: 'walk' }, endCloud: { mood: 'calm', pose: 'float' },
    open, order: orderOf(new Set(open), locked.length > 0), locked,
  };
}
