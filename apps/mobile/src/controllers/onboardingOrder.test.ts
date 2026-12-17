/**
 * The onboarding order and its one-way doors, held by the controller (stage 6
 * S8a). `PreAccountOnboarding.tsx` asks `onboardingBack` what Back does and
 * `resumedPage` where a saved draft reopens; a new look renders the same two
 * answers, so neither view can re-decide them. Each case is today's behaviour,
 * read from the view before the move (nav-map §2).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { onboardingBack, resumedPage, savedPageOf } from './onboardingOrder.ts';
import { FULL_SETUP, FIVE_SETUP } from '../onboarding/flow.ts';
import { GUEST_PAGES } from '../onboarding/guestProgress.ts';
import type { GuestPractice } from '../onboarding/guestModel.ts';
import type { PreAccountPage } from '../onboarding/preAccountDraft.ts';

const at = (page: PreAccountPage, surface: string | null = null, blocked = false, order = FULL_SETUP) =>
  onboardingBack({ blocked, surface, page, questionOrder: order });

describe('Back in onboarding (nav-map §2)', () => {
  test('steps back through the six questions in order, and does nothing on the first page', () => {
    assert.deepEqual(at('hear-it'), { kind: 'none' });
    const walked: PreAccountPage[] = [];
    let page: PreAccountPage = 'plan';
    for (;;) {
      const move = at(page);
      if (move.kind !== 'step') break;
      walked.push(move.to);
      page = move.to;
    }
    assert.deepEqual(walked, ['time', 'focus', 'confidence', 'start-level', 'interests', 'reason', 'hear-it']);
  });

  test('the five-page variant skips the level on the way back', () => {
    assert.deepEqual(at('confidence', null, false, FIVE_SETUP), { kind: 'step', to: 'interests' });
  });

  test('Choose tutor goes back to Your plan', () => {
    assert.deepEqual(at('choose-tutor'), { kind: 'step', to: 'plan' });
  });

  test('every guest page is a one-way door: Back does nothing', () => {
    for (const page of GUEST_PAGES) assert.deepEqual(at(page), { kind: 'none' }, page);
  });

  test('an open surface closes first: Before we start closes with the page motion, the legal views return to it', () => {
    assert.deepEqual(at('choose-tutor', 'start'), { kind: 'close-start' });
    for (const legal of ['privacy', 'policy', 'terms']) assert.deepEqual(at('choose-tutor', legal), { kind: 'surface', to: 'start' });
    assert.deepEqual(at('plan', 'plan'), { kind: 'surface', to: null });
    // A surface over a guest page still closes: the door is the page, not the sheet.
    assert.deepEqual(at('keep', 'plan'), { kind: 'surface', to: null });
  });

  test('refused while a request runs or the page is moving, even with a surface open', () => {
    assert.deepEqual(at('time', null, true), { kind: 'none' });
    assert.deepEqual(at('choose-tutor', 'start', true), { kind: 'none' });
  });
});

describe('where a saved draft reopens', () => {
  const guest = (over: Partial<GuestPractice> = {}) => ({ kept: false, completed: false, ...over }) as GuestPractice;
  const today = '2026-12-15' as never;

  test('retired and detour pages map to the page that replaced them', () => {
    assert.equal(savedPageOf(null), undefined);
    assert.equal(savedPageOf({ page: 'account', accountReturnPage: 'plan' } as never), 'plan');
    assert.equal(savedPageOf({ page: 'account' } as never), 'keep');
    assert.equal(savedPageOf({ page: 'frequency' } as never), 'time');
    assert.equal(savedPageOf({ page: 'save' } as never), 'hear-it');
    assert.equal(savedPageOf({ page: 'first-line' } as never), 'hear-it');
    assert.equal(savedPageOf({ page: 'focus' } as never), 'focus');
  });

  test('remind reopens on keep', () => {
    assert.equal(resumedPage({ savedPage: 'remind', page: 'hear-it', guest: null, today }), 'keep');
  });

  test('a guest page without a live practice reopens on keep only after a finished day, else on the plan', () => {
    assert.equal(resumedPage({ savedPage: 'recap', page: 'hear-it', guest: guest({ finishedAt: [1] }), today }), 'keep');
    assert.equal(resumedPage({ savedPage: 'recap', page: 'hear-it', guest: guest(), today }), 'plan');
  });

  test('a guest page with a live practice reopens the room while it is active, else keep', () => {
    assert.equal(resumedPage({ savedPage: 'keep', page: 'hear-it', guest: guest({ live: { outcome: 'active' } } as never), today }), 'practice');
    assert.equal(resumedPage({ savedPage: 'keep', page: 'hear-it', guest: guest({ live: { outcome: 'ended' } } as never), today }), 'keep');
  });

  test('a setup page reopens where it was; with no saved page the current page stands', () => {
    assert.equal(resumedPage({ savedPage: 'focus', page: 'hear-it', guest: null, today }), 'focus');
    assert.equal(resumedPage({ savedPage: undefined, page: 'reason', guest: null, today }), 'reason');
  });
});

test('the old view asks the controller and no longer decides Back or the resume page itself', () => {
  const view = readFileSync(new URL('../onboarding/PreAccountOnboarding.tsx', import.meta.url), 'utf8');
  assert.match(view, /onboardingBack\(\{/);
  assert.match(view, /resumedPage\(\{/);
  assert.match(view, /savedPageOf\(savedDraft\)/);
  assert.doesNotMatch(view, /previousStep\(page, questionOrder\);\s*if \(previous !== null\)/);
  assert.doesNotMatch(view, /savedDraft\?\.page === 'frequency'/);
});
