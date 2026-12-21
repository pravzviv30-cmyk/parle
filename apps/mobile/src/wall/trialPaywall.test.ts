/**
 * The trial paywall ("P2 · Luvani", 2026-10-19), asked as functions: which
 * kind it is, what it says, what the compare sheet shows, the notices, and the
 * reminder row. apps/mobile has no renderer; the screens only lay these out.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

import { PLANS } from '@luvani/core';

import type { StoreIntroOffer, StoreProduct } from '../purchases/adapter.ts';
import { PURCHASE_TROUBLE, REFRESH_TROUBLE } from '../purchases/paywallView.ts';
import { trialReminderPromised } from '../reminders/trialReminder.ts';
import { trialTimeline } from './trialTimeline.ts';
import {
  compareCards, compareCta, detailLine, effectiveSelection, paywallCta, paywallNotice, paywallOffer, planLine, shouldScheduleTrialReminder, successSummary, trialEndsAt,
} from './trialPaywall.ts';
import {
  PAYWALL_FAILED_TITLE, PAYWALL_LOADING, PAYWALL_PURCHASING, PAYWALL_RESTORE_NONE_TITLE, PAYWALL_STANDARD_TITLE, PAYWALL_SUBSCRIBE,
  PAYWALL_TRY_AGAIN, PAYWALL_UNAVAILABLE_BODY, PAYWALL_UNAVAILABLE_TITLE, SUCCESS_ROW_REMINDER, WALL_CONFIRMING,
} from './wallCopy.ts';
import { chosenOffer, storeTrialMinutes, wallPlanRows } from './wallPlans.ts';

const WEEK: StoreIntroOffer = { priceString: '£0.00', periodUnit: 'WEEK', periodNumberOfUnits: 1, cycles: 1 };
const product = (plan: 'starter' | 'regular', period: 'month' | 'year', price: string, eligible: boolean | null, numeric: number): StoreProduct => ({
  plan, productId: `${plan}_${period}`, title: plan, localizedPrice: price, period, price: numeric, currencyCode: 'GBP',
  ...(period === 'year' ? { localizedPricePerMonth: plan === 'starter' ? '£8.33' : '£12.50' } : {}),
  intro: WEEK, introEligible: eligible as boolean,
});
const offering = (eligible: boolean | null) => ({
  available: true as const,
  products: [product('starter', 'month', '£9.99', eligible, 9.99), product('regular', 'month', '£19.99', eligible, 19.99)],
  yearly: [product('starter', 'year', '£99.99', eligible, 99.99), product('regular', 'year', '£149.99', eligible, 149.99)],
});
const setup = (eligible: boolean | null, productId = 'starter_year', remind = false) => {
  const rows = wallPlanRows(offering(eligible), PLANS)!;
  const chosen = chosenOffer(rows, productId)!;
  const trial = trialTimeline({ offer: chosen, minutes: storeTrialMinutes(PLANS, chosen.plan), remind });
  return { rows, chosen, trial, view: paywallOffer(chosen, trial) };
};
const TRIAL_WORDS = /trial|free for|free\b/i;

describe('trial or standard is decided by the store, and unknown is never eligible', () => {
  test('an eligible yearly offer reads as a trial, with the billed amount as its own bold part', () => {
    const { view } = setup(true);
    assert.equal(view.kind, 'trial');
    assert.equal(view.headline, 'Your first week with Core');
    assert.equal(view.lead, 'Free for 7 days, then ');
    assert.equal(view.billed, '£99.99 a year');
    assert.equal(view.detail, '£8.33 a month, billed yearly. Save 16%');
    assert.equal(view.cta, 'Start 7-day free trial');
    assert.equal(view.disclosure, 'Free for 7 days, then £99.99/year. Renews automatically until you cancel in Apple Subscriptions.');
    assert.deepEqual(view.benefits, []);
  });

  test('ineligible and unknown eligibility both read as standard, with no trial wording anywhere', () => {
    for (const eligible of [false, null]) for (const id of ['starter_year', 'starter_month', 'regular_year']) {
      const { view, trial, rows, chosen } = setup(eligible, id);
      assert.equal(trial, null, 'unknown eligibility rendered as eligible');
      assert.equal(view.kind, 'standard');
      assert.equal(view.headline, PAYWALL_STANDARD_TITLE);
      assert.equal(view.cta, PAYWALL_SUBSCRIBE);
      assert.equal(view.benefits.length, 3);
      for (const line of [view.headline, view.billed, view.detail, view.cta, view.disclosure, ...view.benefits, planLine(rows[0]!, chosen, PLANS)]) {
        assert.doesNotMatch(line, TRIAL_WORDS, `trial wording on a standard paywall: ${line}`);
      }
    }
    assert.equal(setup(false).view.disclosure, '£99.99 billed yearly. Renews automatically until you cancel in Apple Subscriptions.');
    assert.equal(setup(false, 'starter_month').view.detail, 'Billed monthly');
    assert.equal(setup(true, 'starter_month').view.detail, 'Billed monthly after your trial');
  });

  test('the saving is said only when two store prices make a genuine one', () => {
    const { chosen } = setup(false);
    assert.equal(detailLine({ ...chosen, annualSavingsPercent: null }, false), '£8.33 a month, billed yearly');
    assert.equal(detailLine({ ...chosen, perMonth: null, annualSavingsPercent: null }, false), 'Billed yearly');
  });

  test('the plan line is the tier and the catalogue minutes, never a guess', () => {
    const { rows, chosen } = setup(true);
    assert.equal(planLine(rows[0]!, chosen, PLANS), 'Core, about 10 minutes a day');
    assert.equal(planLine(wallPlanRows(offering(true), null)![0]!, chosen, null), 'starter', 'minutes were guessed with no catalogue');
  });
});

describe('the compare sheet', () => {
  test('trial lines show only when this account may take the trial', () => {
    // F912/F913 (2026-10-29): trial lines need a free learner the server has read,
    // and both allowances read in the same words (founder decision 13).
    const FREE = { plan: 'trial', lapsed: false } as const;
    const eligible = compareCards(setup(true).rows, setup(true).chosen, PLANS, FREE);
    assert.deepEqual(eligible.map(card => [card.name, card.price, card.allowance, card.trial]), [
      ['Core', '£99.99 a year', '300 minutes every 30 days (about 10 a day).', 'Free trial: 70 minutes over 7 days'],
      ['Max', '£149.99 a year', '600 minutes every 30 days (about 20 a day), plus Rehearse and Continue a conversation.', 'Free trial: 140 minutes over 7 days'],
    ]);
    assert.deepEqual(compareCards(setup(true).rows, setup(true).chosen, PLANS).map(card => card.trial), [null, null], 'a trial line before the status was read');
    assert.deepEqual(eligible.map(compareCta), ['Continue with Core', 'Continue with Max']);
    for (const unknown of [false, null]) {
      const cards = compareCards(setup(unknown).rows, setup(unknown).chosen, PLANS, FREE);
      assert.deepEqual(cards.map(card => card.trial), [null, null], 'a trial line was shown to an account that may not take it');
      assert.deepEqual(cards.map(compareCta), ['Subscribe to Core', 'Subscribe to Max']);
    }
  });
});

describe('the states say their own words', () => {
  test('purchasing, confirming, failed, try again and a silent cancel', () => {
    const { view } = setup(true);
    assert.deepEqual(paywallCta({ offer: view, busy: true, morphLabel: null, notice: null }), { label: PAYWALL_PURCHASING, dim: 0.6 });
    assert.deepEqual(paywallCta({ offer: view, busy: false, morphLabel: WALL_CONFIRMING, notice: null }), { label: WALL_CONFIRMING, dim: 0.6 });
    const failed = paywallNotice(PURCHASE_TROUBLE, 'buy');
    assert.deepEqual(failed, { title: PAYWALL_FAILED_TITLE, body: 'You haven’t been charged.', danger: true });
    assert.deepEqual(paywallCta({ offer: view, busy: false, morphLabel: null, notice: failed }), { label: PAYWALL_TRY_AGAIN, dim: 1 });
    assert.equal(paywallNotice(REFRESH_TROUBLE, 'restore')?.title, PAYWALL_RESTORE_NONE_TITLE);
    assert.equal(paywallNotice(null, 'buy'), null, 'a cancel in Apple\'s sheet was remarked on');
    assert.deepEqual(paywallCta({ offer: view, busy: false, morphLabel: null, notice: null }), { label: 'Start 7-day free trial', dim: 1 });
  });

  test('loading and unavailable are drawn in the shell with their own copy and no price', () => {
    const screen = (readFileSync(new URL('./useWallController.ts', import.meta.url), 'utf8') + readFileSync(new URL('./WallScreen.tsx', import.meta.url), 'utf8'));
    assert.match(screen, /<WallCta label=\{PAYWALL_LOADING\} dim=\{0.45\} disabled/);
    assert.match(screen, /\{PAYWALL_UNAVAILABLE_TITLE\}/);
    assert.match(screen, /\{PAYWALL_UNAVAILABLE_BODY\}/);
    assert.equal(PAYWALL_LOADING, 'Checking your offer…');
    assert.equal(PAYWALL_UNAVAILABLE_TITLE, 'We couldn’t load plans');
    assert.match(PAYWALL_UNAVAILABLE_BODY, /free practice are still here/);
    const page = readFileSync(new URL('./WallPlansPage.tsx', import.meta.url), 'utf8');
    const loading = page.slice(page.indexOf('function PlansLoading('), page.indexOf('function ComparePlans('));
    assert.doesNotMatch(loading, /billed|price|Text/, 'the loading state drew price text');
  });
});

describe('the reminder is the same real state on the timeline and the success page', () => {
  test('the timeline promises it only when the hook says it will be kept', () => {
    for (const permission of ['granted', 'denied', 'undetermined'] as const) {
      const promised = trialReminderPromised({ available: true, enabled: true, permission });
      const { trial } = setup(true, 'starter_year', promised);
      assert.equal(trial!.nodes.some(node => node.key === 'remind'), permission === 'granted');
    }
  });

  test('the success page names the reminder only once one is scheduled', () => {
    const { chosen } = setup(true);
    const success = { name: 'Core', minutes: 42, perWeek: null, trial: true as const };
    const ends = Date.parse('2026-10-26T09:00:00.000Z');
    const base = { success, offer: chosen, catalogue: PLANS, plan: 'starter' as const, endsAt: ends, reminderAt: ends - 2 * 86_400_000 };
    const scheduled = successSummary({ ...base, reminderScheduled: true });
    assert.deepEqual(scheduled.rows.map(row => row.key), ['Plan', 'Trial ends', SUCCESS_ROW_REMINDER, 'Then']);
    assert.equal(scheduled.body, 'Your Core trial has started. You have 42 minutes with your tutor over the next 7 days.');
    assert.ok(!successSummary({ ...base, reminderScheduled: false }).rows.some(row => row.key === SUCCESS_ROW_REMINDER), 'a reminder row with no reminder');
    const paid = successSummary({ ...base, success: { name: 'Core', minutes: 180, perWeek: 4 }, reminderScheduled: false });
    assert.doesNotMatch(paid.body + paid.rows.map(row => row.key + row.value).join(), /trial/i);
  });

  test('the trial end is the server\'s, else purchase time plus the offer\'s days', () => {
    assert.equal(trialEndsAt('2026-10-26T09:00:00.000Z', 0, 7), Date.parse('2026-10-26T09:00:00.000Z'));
    assert.equal(trialEndsAt(null, 1_000, 7), 1_000 + 7 * 86_400_000);
    assert.equal(trialEndsAt(null, 1_000, null), 1_000 + 7 * 86_400_000);
    assert.equal(trialEndsAt(null, null, 7), null);
    assert.equal(shouldScheduleTrialReminder({ name: 'Core', minutes: 42, perWeek: null, trial: true }, null), false);
    assert.equal(shouldScheduleTrialReminder({ name: 'Core', minutes: 180, perWeek: 4 }, { plan: 'starter' } as never), false, 'a paid plan scheduled a trial reminder');
  });

  test('the screen schedules after confirmation, never asks permission, and the timeline reads the hook', () => {
    const screen = (readFileSync(new URL('./useWallController.ts', import.meta.url), 'utf8') + readFileSync(new URL('./WallScreen.tsx', import.meta.url), 'utf8'));
    assert.match(screen, /remind: trialReminder\.promised,/);
    assert.match(screen, /scheduleTrialReminder\(\{ trialEndsAt: endsAt, now: Date\.now\(\) \}\)/);
    assert.doesNotMatch(screen, /askReminderPermission|requestPermissions/, 'the purchase flow asks for notification permission');
  });
});

describe('an available offering always shows a priced offer', () => {
  const PREVIEW_ENV = { EXPO_PUBLIC_LUVANI_LOCAL_DEVELOPMENT: '1', EXPO_PUBLIC_LUVANI_WALL_PREVIEW: '1' };

  test('with nothing chosen or suggested, the default is Core yearly, then Core monthly, then the first product', () => {
    const rows = wallPlanRows(offering(true), PLANS)!;
    assert.equal(effectiveSelection(rows, null, null), 'starter_year');
    const monthlyOnly = wallPlanRows({ available: true, products: offering(true).products }, PLANS)!;
    assert.equal(effectiveSelection(monthlyOnly, null, null), 'starter_month');
    const maxOnly = wallPlanRows({ available: true, products: [offering(true).products[1]!] }, PLANS)!;
    assert.equal(effectiveSelection(maxOnly, null, null), 'regular_month');
    assert.equal(effectiveSelection(null, null, null), null);
    assert.equal(effectiveSelection([{ ...rows[0]!, offers: [] }], null, null), null, 'a row with no product invented one');
  });

  test('the learner\'s choice and then the suggestion keep priority over the default', () => {
    const rows = wallPlanRows(offering(true), PLANS)!;
    assert.equal(effectiveSelection(rows, null, 'regular_year'), 'regular_year', 'the default overrode a preselect');
    assert.equal(effectiveSelection(rows, 'regular_month', 'starter_year'), 'regular_month', 'the page chose over the learner');
    assert.equal(effectiveSelection(rows, 'gone', null), 'starter_year', 'a product that left the store stayed chosen');
  });

  test('the preview offering renders the full trial paywall by default, and unknown eligibility the standard one', async () => {
    const { previewOffering } = await import('./preview.ts');
    const preview = previewOffering(PREVIEW_ENV)!;
    assert.ok(preview.available);
    const rows = wallPlanRows(preview, PLANS)!;
    const chosen = chosenOffer(rows, effectiveSelection(rows, null, null))!;
    const view = paywallOffer(chosen, trialTimeline({ offer: chosen, minutes: storeTrialMinutes(PLANS, chosen.plan), remind: false }));
    assert.equal(view.kind, 'trial');
    assert.equal(view.headline, 'Your first week with Core');
    assert.equal(`${view.lead}${view.billed}`, 'Free for 7 days, then £119.99 a year');
    assert.equal(view.billed, '£119.99 a year', 'the billed amount is not its own (bold) part');
    assert.equal(view.detail, '£10.00 a month, billed yearly. Save 33%');
    assert.equal(view.cta, 'Start 7-day free trial');
    const unknown = { ...preview, products: preview.products.map((p: StoreProduct) => ({ ...p, introEligible: null as unknown as boolean })), yearly: preview.yearly!.map((p: StoreProduct) => ({ ...p, introEligible: null as unknown as boolean })) };
    const unknownRows = wallPlanRows(unknown, PLANS)!;
    const plain = chosenOffer(unknownRows, effectiveSelection(unknownRows, null, null))!;
    assert.equal(paywallOffer(plain, trialTimeline({ offer: plain, minutes: 42, remind: false })).kind, 'standard', 'unknown eligibility rendered as eligible');
  });

  test('the empty plans page cannot draw: the screen always chooses, and a plans page with nothing to price is unavailable', () => {
    const screen = (readFileSync(new URL('./useWallController.ts', import.meta.url), 'utf8') + readFileSync(new URL('./WallScreen.tsx', import.meta.url), 'utf8'));
    const page = readFileSync(new URL('./WallPlansPage.tsx', import.meta.url), 'utf8');
    assert.match(screen, /const showing = \(closing \? attempt\?\.offer.productId : null\) \?\? effectiveSelection\(planRows, selected, suggestion, entry === 'locked' && feature !== null \? requiredPlan\(feature\) : 'starter'\);\s*const chosen = \(closing \? attempt\?\.offer : null\) \?\? chosenOffer\(planRows, showing\);/);
    assert.match(screen, /const unavailable = offeringLoaded && \(page === undefined \|\| \(page === 'plans' && chosen === null\)\);/);
    assert.match(page, /\{loading \? <PlansLoading \/> : offer !== null && <>/);
    assert.doesNotMatch(page, /PLANS_TITLE/, 'the old empty headline branch is still drawable');
    // Every combination of store answer the adapter can give, with products, picks something.
    for (const eligible of [true, false, null]) {
      const rows = wallPlanRows(offering(eligible), PLANS)!;
      assert.notEqual(chosenOffer(rows, effectiveSelection(rows, null, null)), null);
    }
  });
});

describe('Ask to Buy (F845)', () => {
  test('a deferred store purchase is reported to the wall as waiting for approval', async () => {
    // react-native-purchases rejects purchasePackage with PAYMENT_PENDING_ERROR
    // ("20") and userCancelled false when StoreKit defers the transaction.
    const { storeActionFromError } = await import('../purchases/storeError.ts');
    const deferred = storeActionFromError({ code: '20', userCancelled: false });
    assert.deepEqual(deferred, { ok: false, cancelled: false, deferred: true });
    assert.deepEqual(storeActionFromError({ code: '1', userCancelled: true }), { ok: false, cancelled: true });
    assert.deepEqual(storeActionFromError(new Error('boom')), { ok: false, cancelled: false });

    const { ownedStoreSettlement } = await import('../purchases/storeSettlement.ts');
    const outcome = await ownedStoreSettlement(async () => deferred, async () => { throw new Error('must not refresh'); }, () => true);
    assert.deepEqual(outcome, { kind: 'awaiting-approval' });

    const paywallView = await import('../purchases/paywallView.ts') as Record<string, unknown>;
    const message = (paywallView.restoreTrouble as (o: unknown) => string | null)(outcome);
    assert.notEqual(message, null);
    const notice = paywallNotice(message, 'buy');
    assert.equal(notice?.title, 'Waiting for approval');
    assert.equal(notice?.danger, false);
    assert.doesNotMatch(`${notice?.title} ${notice?.body}`, /—/, 'an em dash in learner copy');
    const { pendingCheckoutNotice } = await import('./trialPaywall.ts') as unknown as { pendingCheckoutNotice: (deferred: boolean) => { title: string | null } | null };
    assert.equal(pendingCheckoutNotice(true)?.title, 'Waiting for approval');
    assert.equal(pendingCheckoutNotice(false), null, 'the ordinary pending checkout lost its own card');
  });

  test('start again never grants, never starts a trial and never schedules the reminder', async () => {
    const screen = (readFileSync(new URL('./useWallController.ts', import.meta.url), 'utf8') + readFileSync(new URL('./WallScreen.tsx', import.meta.url), 'utf8'));
    const from = screen.indexOf('  const startAgain = async () => {');
    assert.notEqual(from, -1, 'start again is gone');
    const body = screen.slice(from, screen.indexOf('\n  };\n', from));
    for (const forbidden of [/WALL_READY/, /setGrantReadPending/, /setPurchaseAccepted/, /storeGranted\.current = true/, /boughtTrial/, /boughtAt/, /scheduleTrialReminder/, /setReminder/, /purchases\.purchase\(/, /restorePurchases\(/, /settleStoreAction/, /beginPendingPurchase/, /setConfirmedGrant/, /publishCelebrations/]) {
      assert.doesNotMatch(body, forbidden, `start again reached ${forbidden}`);
    }
    // It runs only between store actions, under the same guards as every other one.
    assert.match(body, /busy \|\| storeActionInFlight\.current\) return;/);
    assert.match(body, /purchases\.storeHolds\(user\.id, true\)/);
    assert.match(body, /resolvePendingCheckout\(/);
    // Every await is followed by an owner check.
    const awaits = body.split('await ').length - 1;
    const checks = (body.match(/if \(owner !== scopeGeneration\(\)\) return;/g) ?? []).length;
    assert.ok(awaits > 0 && checks >= awaits, `${awaits} awaits but ${checks} owner checks`);
    // The web store has nothing to hold, so it can never clear a fence by itself.
    const { purchases } = await import('../purchases/adapter.ts');
    assert.equal(await purchases.storeHolds('someone', true), 'unknown');
    assert.equal(await purchases.storeHolds('someone', false), 'unknown');
  });
});
