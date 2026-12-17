/**
 * The onboarding order and its one-way doors (stage 6 S8a, audit C1).
 *
 * Moved out of `PreAccountOnboarding.tsx` unchanged, so the old view and the
 * new look ask one place what Back does and where a saved draft reopens. The
 * order itself is `flow.ts`; the guest pages are `guestProgress.ts`. Nothing
 * here renders, stores or plays a sound: the view does those with the answer.
 */
import { previousStep } from '../onboarding/flow.ts';
import { GUEST_PAGES, resumePage } from '../onboarding/guestProgress.ts';
import { guestPracticeDays, type GuestPractice } from '../onboarding/guestModel.ts';
import type { PreAccountOnboardingDraft, PreAccountPage } from '../onboarding/preAccountDraft.ts';
import type { DayKey } from '@luvani/core';

/** What Back does: nothing, close "Before we start" with the page motion, change the open surface, or step back one page. */
export type BackMove =
  | { kind: 'none' }
  | { kind: 'close-start' }
  | { kind: 'surface'; to: 'start' | null }
  | { kind: 'step'; to: PreAccountPage };

export function onboardingBack({ blocked, surface, page, questionOrder }: {
  /** A request is settling or the page is moving: Back is refused. */
  blocked: boolean;
  surface: string | null;
  page: PreAccountPage;
  questionOrder: readonly PreAccountPage[];
}): BackMove {
  // Admission acquires this ref synchronously, before busy can rerender.
  // Hardware Back must not dismiss consent while that request is settling.
  if (blocked) return { kind: 'none' };
  if (surface) {
    if (surface === 'start') return { kind: 'close-start' };
    return { kind: 'surface', to: ['privacy', 'policy', 'terms'].includes(surface) ? 'start' : null };
  }
  // A guest page is a one-way door: the practice has started.
  if (GUEST_PAGES.includes(page)) return { kind: 'none' };
  const previous = previousStep(page, questionOrder);
  return previous !== null ? { kind: 'step', to: previous } : { kind: 'none' };
}

/** The page a saved draft names, with retired and detour pages mapped to the page that replaced them. */
export function savedPageOf(savedDraft: Pick<PreAccountOnboardingDraft, 'page' | 'accountReturnPage'> | null | undefined): PreAccountPage | null | undefined {
  return savedDraft?.page === 'account' ? savedDraft.accountReturnPage ?? 'keep' : savedDraft?.page === 'frequency' ? 'time' : savedDraft?.page === 'save' || savedDraft?.page === 'first-line' ? 'hear-it' : savedDraft?.page;
}

/**
 * Where onboarding reopens. A guest page needs its record, and day one and the
 * save card a finished practice on this phone (F754); otherwise an earlier page opens.
 */
export function resumedPage({ savedPage, page, guest: value, today }: {
  savedPage: PreAccountPage | null | undefined;
  page: PreAccountPage;
  guest: GuestPractice | null;
  today: DayKey;
}): PreAccountPage {
  return (savedPage ?? page) === 'remind' ? 'keep' : value && !value.live && GUEST_PAGES.includes(savedPage ?? page) ? (value.finishedAt?.length ? 'keep' : 'plan') : value?.live && GUEST_PAGES.includes(savedPage ?? page) ? (value.live.outcome === 'active' ? 'practice' : 'keep') : resumePage(savedPage ?? page, value !== null, guestPracticeDays(value), today);
}
