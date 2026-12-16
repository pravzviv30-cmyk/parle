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

export const JOURNEY_LOOK_COPY = {
  withPlan: (plan: string) => `With ${plan}`,
} as const;

export interface JourneyScreen {
  state: JourneyState;
  /** In the band (proud walk, small) or the new learner's card (wave walk). */
  cloud: JourneyCloud;
  /** At the end of the page, after the tiles. */
  endCloud: JourneyCloud;
  /** Open sections, in the old tab's order. "Help you needed" is off (bn:117). */
  open: JourneySectionKey[];
  /** The locked sections as one card per plan: one badge, the teaser lines ticked (bn:116). */
  locked: { title: string; plan: string; feature: string; lines: string[] }[];
}

export function journeyScreen(input: { read: 'loading' | 'unread' | 'ready'; empty: boolean; sections: readonly JourneySection[] }): JourneyScreen {
  const none = { cloud: null, endCloud: null, open: [], locked: [] };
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
  return {
    state: 'ready', cloud: { mood: 'proud', pose: 'walk' }, endCloud: { mood: 'calm', pose: 'float' },
    open: shown.filter((s) => !s.locked).map((s) => s.key), locked,
  };
}
