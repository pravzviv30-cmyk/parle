import { useEffect, useRef, useState } from 'react';

import { useAuth } from '../auth/useAuth.tsx';
import { beginPendingPurchase, clearPendingPurchase, confirmsPendingPurchase, loadPendingPurchase, markPendingDeferred, resolvePendingCheckout, type PendingPurchase } from '../purchases/pendingPurchase.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { trackProductEvent } from '../analytics/track.ts';
import { purchasePill, wallSuccess } from './wallSuccess.ts';
import { WALL_CONFIRMING } from './wallCopy.ts';
import { useHardwareBack } from '../nav/useHardwareBack.ts';
import { purchases, type PaidPlan, type StoreOffering } from '../purchases/adapter.ts';
import type { BillingStatus } from '../purchases/billingStatus.ts';
import { fetchBillingStatus, refreshBilling } from '../purchases/client.ts';
import { paywallSurface, restoreTrouble } from '../purchases/paywallView.ts';
import { restorePurchases, settleStoreAction } from '../purchases/restore.ts';
import { scheduleTrialReminder } from '../reminders/trialReminderSync.ts';
import { useTrialReminder } from '../reminders/useTrialReminder.ts';
import { latestCatalogue, noteCatalogue } from './catalogue.ts';
import { PAYWALL_START_AGAIN_TROUBLE, PAYWALL_START_AGAIN_WAIT, PLAN_YOURS, WALL_DONE, WALL_NEXT, WALL_READY, YOURS_NEXT } from './wallCopy.ts';
import { chosenOffer, currentPaidPlan, storeTrialMinutes, trialCopyAllowed, wallPlanRows, wallSuggestion, type GoalRead, type WallPlanOffer, type WallChosen } from './wallPlans.ts';
import { requiredPlan, type LockedFeature } from '../purchases/featureLocks.ts';
import { trialTimeline } from './trialTimeline.ts';
import { effectiveSelection, paywallCta, paywallNotice, paywallOffer, shouldScheduleTrialReminder, trialEndsAt } from './trialPaywall.ts';
import { previewCatalogue, previewOffering } from './preview.ts';
import { doorChange, wallAction, wallPages, type WallDoor, type WallEntry } from './wallPages.ts';
import { publishCelebrations } from '../celebrate/events.ts';
import { purchaseMoment } from '../celebrate/purchaseMoment.ts';
import { useGame } from '../game/GameProvider.tsx';
import { ICON_MOTION } from '../icons/iconMotion.ts';
import { MORPH } from '../motion/tokens.ts';

/**
 * How long the pill's check stays before the success page takes over: the
 * check draws, then holds (MORPH.hold), so the learner sees it land.
 */
const CHECK_HELD_MS = ICON_MOTION.check.wipeAt + ICON_MOTION.check.wipe + MORPH.hold;

/**
 * The wall's controller (stage 6 S7a, audit C1): everything the wall reads,
 * decides and asks the store, moved out of `WallScreen.tsx` line for line, so
 * the old view and the rebuilt one render the same purchase, restore and settle.
 *
 * It draws nothing. A view calls it once, above any early return, and renders
 * what it returns. `moneyUntouched.test.ts` pins its money functions by the
 * hashes they had in the screen, and `wallController.test.ts` holds the seam.
 */
export interface WallControllerInput {
  entry: WallEntry;
  /** The locked feature that opened this wall (F910), or null. */
  feature?: LockedFeature | null;
  /** Explore's plan lock, which is no feature: the collections brief, with Core chosen. */
  unlock?: 'collections' | null;
  onLeave: () => void;
  onStartSpeaking: (canResume: boolean) => void;
}

export function useWallController({
  entry,
  feature = null,
  unlock = null,
  onLeave,
  onStartSpeaking,
}: WallControllerInput) {
  const { user } = useAuth();
  const wallOwner = useRef({ generation: scopeGeneration(), userId: user?.id ?? null }).current;
  const ownsWall = wallOwner.generation === scopeGeneration() && wallOwner.userId === (user?.id ?? null);
  // The chosen way to pay, by store product id: a plan is bought yearly or
  // monthly (D16), and the product decides which.
  const [selected, setSelected] = useState<string | null>(null);
  // Whether the learner has chosen for themselves. Until then the page may
  // choose for them once (`preselectedOffer`); after it, never again.
  const touched = useRef(false);
  // True while the plans page's own pill answers the purchase it started: it
  // turns while the store and then the server answer, and draws its check only
  // once the server has confirmed the entitlement.
  const [closing, setClosing] = useState(false);
  // Store terms for the purchase this wall started, kept through confirmation.
  const purchaseAttempt = useRef<{ offer: WallChosen; startedAt: number } | null>(null);
  // Read once the game layer has answered (or failed), so the suggestion waits for both reads (F907).
  const game = useGame();
  const goal: GoalRead = { loaded: game.view !== null || game.failed, target: game.view?.goal?.target ?? null };
  // The trial-ending reminder's real state: the timeline promises it only when
  // it will be kept, and the success page names it only once it is scheduled.
  const trialReminder = useTrialReminder();
  // What the learner last asked the store for, so a notice can say which ended.
  const lastAction = useRef<'buy' | 'restore' | null>(null);
  const remindedFor = useRef<number | null>(null);
  const [reminder, setReminder] = useState<{ scheduled: boolean; endsAt: number | null }>({ scheduled: false, endsAt: null });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [offering, setOffering] = useState<StoreOffering>({ available: false });
  const [offeringLoaded, setOfferingLoaded] = useState(false);
  const [status, setStatus] = useState<BillingStatus | null>(null);
  // Whether the first status read has answered (or failed). Until then the
  // plans page waits, so it never draws trial copy and then takes it back (F912).
  const [statusRead, setStatusRead] = useState(false);
  const [retry, setRetry] = useState(0);
  const [confirmedGrant, setConfirmedGrant] = useState<BillingStatus | null>(null);
  const [grantReadPending, setGrantReadPending] = useState(false);
  const [purchaseAccepted, setPurchaseAccepted] = useState(false);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(null);
  const [pendingRead, setPendingRead] = useState<'loading' | 'ready' | 'unread'>('loading');
  const [pendingAttempt, setPendingAttempt] = useState(0);
  const storeActionInFlight = useRef(false);
  const storeGranted = useRef(false);
  const shown = useRef(false);
  const left = useRef(false);
  useEffect(() => {
    setBusy(false);
    setMessage(null);
    setStatus(null);
    setStatusRead(false);
    setConfirmedGrant(null);
    setSelected(null);
    touched.current = false;
    setClosing(false);
    purchaseAttempt.current = null;
    setGrantReadPending(false);
    setPurchaseAccepted(false);
    storeActionInFlight.current = false;
    storeGranted.current = false;
    lastAction.current = null;
    remindedFor.current = null;
    setReminder({ scheduled: false, endsAt: null });
  }, [user?.id, ownsWall]);

  useEffect(() => {
    let cancelled = false;
    const owner = scopeGeneration();
    setPendingRead('loading'); setPendingPurchase(null);
    if (user === null) { setPendingRead('ready'); return; }
    void loadPendingPurchase().then(pending => {
      if (cancelled || owner !== scopeGeneration()) return;
      setPendingPurchase(pending); setPendingRead('ready');
      if (pending === null) return;
      storeGranted.current = true;
      // A quiet look on open, with no store sync and so no Apple ID prompt: the
      // fence comes down only when the server confirms or the store holds nothing.
      const id = user.id;
      void Promise.all([purchases.storeless === true ? 'storeless' as const : purchases.storeHolds(id, false), fetchBillingStatus(id)]).then(async ([store, server]) => {
        if (cancelled || owner !== scopeGeneration() || storeActionInFlight.current) return;
        if (resolvePendingCheckout(pending, store, server, 'open') !== 'clear') return;
        const cleared = await clearPendingPurchase(pending).catch(() => false);
        if (cancelled || owner !== scopeGeneration() || !cleared) return;
        setPendingPurchase(null); storeGranted.current = false;
      }).catch(() => {});
    }).catch(() => {
      if (!cancelled && owner === scopeGeneration()) setPendingRead('unread');
    });
    return () => { cancelled = true; };
  }, [user?.id, pendingAttempt]);

  // The account in hand, for the plans page's minutes left. The same read the
  // Settings card makes. It never blocks the wall: until it answers, and when it
  // cannot, the page simply says nothing about the account. It is read again
  // once a purchase or restore has granted something, so the minutes above the
  // plans are never the ones from before the learner paid.
  const granted = message === WALL_READY;
  useEffect(() => {
    let cancelled = false;
    setConfirmedGrant(null);
    if (user === null) return;
    setGrantReadPending(granted);
    void fetchBillingStatus(user.id).then((next) => {
      if (!cancelled && wallOwner.generation === scopeGeneration()) {
        setStatus(next);
        setStatusRead(true);
        if (granted) { setConfirmedGrant(next); setGrantReadPending(false); }
      }
    }).catch(() => {
      if (!cancelled && wallOwner.generation === scopeGeneration()) setStatusRead(true);
      if (!cancelled && wallOwner.generation === scopeGeneration() && granted) setGrantReadPending(false);
    });
    return () => {
      cancelled = true;
    };
  }, [user, retry, granted]);

  useEffect(() => {
    let cancelled = false;
    setOfferingLoaded(false);
    setOffering({ available: false });
    // In a preview there is no session behind this, so nothing has sent a
    // catalogue and the plans page would show no minutes. `noteCatalogue`
    // ignores null, so on every real build this line does nothing at all.
    noteCatalogue(previewCatalogue());
    // A store that answers nothing is the expected answer today, and the page
    // list is built from it rather than around it.
    if (user === null) {
      setOffering(previewOffering() ?? { available: false });
      setOfferingLoaded(true);
      return;
    }
    void purchases.offering(user.id).then((next) => {
      if (cancelled || wallOwner.generation !== scopeGeneration()) return;
      // The real store first, always. The fixture stands in only when there is no
      // store and this is a preview build, which is never a build a learner has.
      setOffering(next.available ? next : (previewOffering() ?? next));
      setOfferingLoaded(true);
    }).catch(() => {
      if (cancelled || wallOwner.generation !== scopeGeneration()) return;
      setOffering({ available: false });
      setOfferingLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [retry, user?.id]);

  const storeHasPlans = paywallSurface(offering) !== null;
  const pages = wallPages({ entry, storeHasPlans });
  const page = pages[index];
  const planRows = wallPlanRows(offering, latestCatalogue());
  const attempt = ownsWall ? purchaseAttempt.current : null;
  const acceptedAttempt = attempt !== null && granted && purchaseAccepted && confirmedGrant?.plan === attempt.offer.plan ? attempt : null;
  const success = granted ? wallSuccess(confirmedGrant, latestCatalogue(), acceptedAttempt?.offer.hasFreeTrial === true) : null;

  // The page's own suggestion (D16, README Part 5.G): the yearly product of the
  // plan that covers the learner's daily goal, chosen once, while nothing is,
  // and only once the server has said what the learner holds. It is not the
  // learner's choice, so it records nothing: `plan_selected` is fired by a tap
  // alone, in `onSelect` below.
  const suggestion = wallSuggestion(planRows, goal, status, entry === 'locked' ? feature : null, entry === 'locked' && unlock === 'collections' ? 'starter' : null);
  // What the page shows and the button buys: the learner's choice, else the
  // suggestion, else the default (Starter yearly), so an available offering
  // always shows a priced offer (`effectiveSelection`).
  const showing = (closing ? attempt?.offer.productId : null) ?? effectiveSelection(planRows, selected, suggestion, entry === 'locked' && feature !== null ? requiredPlan(feature) : 'starter');
  const chosen = (closing ? attempt?.offer : null) ?? chosenOffer(planRows, showing);
  useEffect(() => {
    if (touched.current || selected !== null || suggestion === null) return;
    setSelected(suggestion);
  }, [suggestion, selected]);

  // A navigate that changes this mounted wall's door in place (a lock tap or
  // the limit over the launch wall) starts the new door at its first page,
  // with its own suggestion and brief (`doorChange`).
  const door = useRef<WallDoor>({ entry, feature: feature ?? unlock });
  useEffect(() => {
    const change = doorChange(door.current, { entry, feature: feature ?? unlock }, touched.current);
    door.current = { entry, feature: feature ?? unlock };
    if (change.resetIndex) setIndex(0);
    if (change.clearSelection) setSelected(null);
  }, [entry, feature, unlock]);

  // The pill's state while it answers its own purchase. Busy while the store,
  // and then the server, answer; done, the check, only once the server has
  // confirmed the entitlement the success page names. A cancel or a failure is
  // idle again: the words come back, nothing shakes.
  const morph = purchasePill({ closing, busy, granted, purchaseAccepted, grantReadPending, success });
  const holding = closing && morph !== 'idle';
  // A failed or cancelled attempt without a pending checkout has no receipt.
  useEffect(() => {
    if (!closing && !busy && pendingPurchase === null && !granted) purchaseAttempt.current = null;
  }, [closing, busy, pendingPurchase, granted]);
  useEffect(() => {
    if (closing && morph === 'idle') setClosing(false);
  }, [closing, morph]);
  useEffect(() => {
    if (morph !== 'done') return undefined;
    const held = setTimeout(() => setClosing(false), CHECK_HELD_MS);
    return () => clearTimeout(held);
  }, [morph]);

  // Fired once per showing, with the door and the length, because a drop-off at
  // page two says nothing without knowing how many pages there were.
  useEffect(() => {
    if (!offeringLoaded || pages.length === 0 || shown.current) return;
    shown.current = true;
    void trackProductEvent({ name: 'wall_shown', properties: { entry, pages: pages.length } });
    // The page count is settled by the time this runs, and re-firing on a page
    // turn would make one showing look like several.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offeringLoaded, entry, pages.length]);

  useEffect(() => {
    if (!offeringLoaded || page === undefined) return;
    void trackProductEvent({ name: 'wall_page_seen', properties: { page, index } });
  }, [offeringLoaded, page, index]);

  // The purchase celebration (come alive, F743): only when the success page
  // below is the one showing, which needs the server's confirmed entitlement
  // (`wallSuccess`), and only after a purchase this wall made, never a restore.
  // Keyed by the confirmed grant, so it plays once on any device. Above every
  // early return, so the hooks run in one order on every render.
  const celebrated = useRef<string | null>(null);
  // While the pill holds its check the moment waits, so it opens with the
  // success page under it rather than over the check.
  useEffect(() => {
    if (holding || !ownsWall || pendingRead !== 'ready' || !granted || !purchaseAccepted || confirmedGrant === null) return;
    if (wallSuccess(confirmedGrant, latestCatalogue()) === null) return;
    const moment = purchaseMoment(confirmedGrant, Date.now());
    if (moment === null || celebrated.current === moment.key) return;
    celebrated.current = moment.key;
    publishCelebrations([moment]);
  }, [ownsWall, pendingRead, granted, purchaseAccepted, confirmedGrant, holding]);

  // The trial bought here is confirmed: schedule its reminder for the
  // server's period end (else purchase time plus the offer's trial days).
  // Never asks for notification permission; `scheduleTrialReminder` keeps
  // its own promise rule and answers whether a reminder is now scheduled.
  useEffect(() => {
    if (acceptedAttempt === null || !shouldScheduleTrialReminder(success, confirmedGrant)) return;
    const endsAt = trialEndsAt(confirmedGrant?.periodEnd ?? null, acceptedAttempt.startedAt, acceptedAttempt.offer.trialDays);
    if (endsAt === null || remindedFor.current === endsAt) return;
    remindedFor.current = endsAt;
    const owner = scopeGeneration();
    setReminder({ scheduled: false, endsAt });
    void scheduleTrialReminder({ trialEndsAt: endsAt, now: Date.now() })
      .then((scheduled) => { if (owner === scopeGeneration()) setReminder({ scheduled, endsAt }); })
      .catch(() => {});
  }, [acceptedAttempt, success, confirmedGrant]);

  const leave = (destination: 'back' | 'speak' = 'back', returnToApp: () => void = onLeave) => {
    if (left.current) return;
    left.current = true;
    if (user) void trackProductEvent({ name: 'wall_left', properties: { entry, outcome: granted ? 'granted' : 'unchanged', destination } }, { userId: user.id, generation: scopeGeneration() });
    if (destination === 'speak') onStartSpeaking(granted && confirmedGrant?.canStart === true); else returnToApp();
  };
  const back = () => (index > 0 && !granted ? setIndex((at) => at - 1) : leave());
  useHardwareBack(true, back);

  const action = wallAction(pages, index);
  const trial = trialCopyAllowed(status) ? trialTimeline({
    offer: chosen,
    minutes: chosen === null ? null : storeTrialMinutes(latestCatalogue(), chosen.plan),
    remind: trialReminder.promised,
  }) : null;

  /**
   * The half that happens once the store has answered, shared with restore.
   *
   * `done` is the only ending that may say the speaking time is ready, because
   * since F265 it is the only one that means the server granted something.
   */
  const settle = async (outcome: Awaited<ReturnType<typeof settleStoreAction>>, plan: PaidPlan, checkout: PendingPurchase) => {
    const owner = scopeGeneration();
    void trackProductEvent({ name: 'purchase_settled', properties: { plan, outcome: outcome.kind } });
    // These outcomes are reachable only after the store accepted a purchase.
    // A delayed server grant must never invite a second store transaction.
    const accepted = outcome.kind === 'done' || outcome.kind === 'refresh-trouble' || outcome.kind === 'nothing-granted';
    if (accepted) { storeGranted.current = true; setPurchaseAccepted(true); }
    const matching = outcome.kind === 'done' && outcome.plan === plan;
    if (matching || outcome.kind === 'cancelled' || outcome.kind === 'not-charged') {
      const cleared = await clearPendingPurchase(checkout).catch(() => false);
      if (owner !== scopeGeneration()) return;
      if (cleared) { setPendingPurchase(null); if (!matching) storeGranted.current = false; }
    }
    if (outcome.kind === 'awaiting-approval') {
      // Ask to Buy: no grant and the fence stays. Only the saved words change, so a reopen still says it.
      await markPendingDeferred(checkout).catch(() => false);
      if (owner !== scopeGeneration()) return;
      setPendingPurchase({ ...checkout, deferred: true });
    }
    setGrantReadPending(matching);
    setMessage(matching ? WALL_READY : restoreTrouble(outcome));
    storeActionInFlight.current = false;
    setBusy(false);
  };

  const buy = async () => {
    if (!ownsWall || pendingRead !== 'ready' || pendingPurchase !== null || user === null || chosen === null || busy || granted || storeGranted.current || storeActionInFlight.current) return;
    const owner = scopeGeneration();
    storeActionInFlight.current = true;
    setBusy(true);
    setMessage(null);
    const standing = await fetchBillingStatus(user.id);
    if (owner !== scopeGeneration()) return;
    if (standing === null || (standing.plan === chosen.plan && !standing.lapsed)) {
      setMessage(standing === null ? 'Your current plan could not be checked. Try again before buying.' : 'You already have this plan. Check your store subscription instead of buying it again.');
      storeActionInFlight.current = false; setBusy(false); return;
    }
    const checkout = { plan: chosen.plan, productId: chosen.productId, before: { plan: standing.plan, periodEnd: standing.periodEnd } };
    try {
      if (!(await beginPendingPurchase(checkout))) throw new Error('checkout fence unavailable');
    } catch {
      if (owner === scopeGeneration()) {
        setPendingRead('unread'); setBusy(false); storeActionInFlight.current = false;
      }
      return;
    }
    if (owner !== scopeGeneration()) return;
    setPendingPurchase(checkout);
    void trackProductEvent({ name: 'purchase_started', properties: { plan: chosen.plan } });
    const outcome = await settleStoreAction(user.id, () => purchases.purchase(user.id, chosen.productId));
    if (owner !== scopeGeneration()) return;
    await settle(outcome, chosen.plan, checkout);
  };

  const restore = async () => {
    if (!ownsWall || user === null || busy || granted || storeGranted.current || storeActionInFlight.current) return;
    const owner = scopeGeneration();
    storeActionInFlight.current = true;
    setBusy(true);
    setMessage(null);
    const outcome = await restorePurchases(user.id, 'wall');
    if (owner !== scopeGeneration()) return;
    if (outcome.kind === 'done') storeGranted.current = true;
    setGrantReadPending(outcome.kind === 'done');
    setMessage(outcome.kind === 'done' ? WALL_READY : restoreTrouble(outcome));
    storeActionInFlight.current = false;
    setBusy(false);
  };

  const checkAcceptedPurchase = async () => {
    if (!ownsWall || user === null || pendingPurchase === null || busy || storeActionInFlight.current) return;
    const owner = scopeGeneration();
    storeActionInFlight.current = true; setBusy(true);
    const refreshed = await refreshBilling(user.id, owner);
    if (owner !== scopeGeneration()) return;
    const standing = refreshed?.granted ? await fetchBillingStatus(user.id) : null;
    if (owner !== scopeGeneration()) return;
    if (confirmsPendingPurchase(pendingPurchase, standing)) {
      const cleared = await clearPendingPurchase(pendingPurchase).catch(() => false);
      if (owner !== scopeGeneration()) return;
      if (cleared) {
        setPendingPurchase(null); setGrantReadPending(true); setMessage(WALL_READY);
      } else setMessage('Your paid plan was confirmed, but its local checkout record could not be cleared. Try again.');
    } else setMessage('Your store request is still waiting for its matching paid plan. Please check again shortly.');
    storeActionInFlight.current = false; setBusy(false);
  };

  /**
   * The pending page's way out of a checkout the store no longer holds (a
   * declined or expired Ask to Buy, a failed sheet). It syncs with the store,
   * reads the server, and clears the fence only on `resolvePendingCheckout`'s
   * clear. It never buys, restores, grants or schedules anything.
   */
  const startAgain = async () => {
    if (!ownsWall || user === null || pendingPurchase === null || busy || storeActionInFlight.current) return;
    const owner = scopeGeneration();
    const record = pendingPurchase;
    storeActionInFlight.current = true; setBusy(true); setMessage(null);
    const store = purchases.storeless === true ? 'storeless' as const : await purchases.storeHolds(user.id, true);
    if (owner !== scopeGeneration()) return;
    await refreshBilling(user.id, owner);
    if (owner !== scopeGeneration()) return;
    const standing = await fetchBillingStatus(user.id);
    if (owner !== scopeGeneration()) return;
    const answer = resolvePendingCheckout(record, store, standing, 'start-again');
    if (answer === 'clear') {
      const cleared = await clearPendingPurchase(record).catch(() => false);
      if (owner !== scopeGeneration()) return;
      if (cleared) {
        setPendingPurchase(null);
        if (!purchaseAccepted) storeGranted.current = false;
        if (standing !== null) setStatus(standing);
        const plans = pages.indexOf('plans');
        if (plans >= 0) setIndex(plans);
      } else setMessage(PAYWALL_START_AGAIN_TROUBLE);
    } else setMessage(answer === 'wait' ? PAYWALL_START_AGAIN_WAIT : PAYWALL_START_AGAIN_TROUBLE);
    storeActionInFlight.current = false; setBusy(false);
  };

  const interactionLocked = () => !ownsWall || wallOwner.generation !== scopeGeneration() || busy || holding ||
    pendingRead !== 'ready' || pendingPurchase !== null || granted || storeActionInFlight.current || storeGranted.current;

  const forward = () => {
    if (action === 'buy') {
      if (interactionLocked() || user === null || chosen === null || currentPaidPlan(status) === chosen.plan) return;
      lastAction.current = 'buy';
      purchaseAttempt.current = { offer: chosen, startedAt: Date.now() };
      setClosing(true);
      void buy();
      return;
    }
    if (action === 'done') {
      leave();
      return;
    }
    setIndex((at) => at + 1);
  };

  // What the page says for the chosen product (trial or standard), the notice
  // above the button, and the button itself: all decided in trialPaywall.ts.
  const offerView = chosen === null ? null : paywallOffer(chosen, trial, { lapsed: status?.lapsed === true, unlocks: entry === 'locked' ? feature : null });
  // The learner's own plan is not offered as a purchase (F912); buy() still refuses it.
  const ownPlan = chosen !== null && currentPaidPlan(status) === chosen.plan;
  const notice = paywallNotice(message, lastAction.current);
  const morphLabel = morph === 'done' ? WALL_READY : granted && morph === 'busy' ? WALL_CONFIRMING : null;
  const cta = action === 'buy'
    ? paywallCta({ offer: offerView, busy, morphLabel, notice })
    : { label: action === 'to-plans' ? YOURS_NEXT : action === 'done' ? WALL_DONE : WALL_NEXT, dim: 1 };
  const label = action === 'buy' && ownPlan && morph === 'idle' ? PLAN_YOURS : cta.label;
  const onRestore = () => {
    if (interactionLocked() || user === null) return;
    purchaseAttempt.current = null;
    lastAction.current = 'restore';
    void restore();
  };

  // Which of the wall's two waiting states the view draws instead of a page.
  const unavailable = offeringLoaded && (page === undefined || (page === 'plans' && chosen === null));
  const loading = !offeringLoaded || (user !== null && !statusRead && page === 'plans');

  const onSelect = (offer: WallPlanOffer) => {
    if (interactionLocked()) return;
    // The learner's own choice, and the only place one is recorded.
    touched.current = true;
    setSelected(offer.productId);
    void trackProductEvent({ name: 'plan_selected', properties: { plan: offer.plan } });
  };

  return {
    ownsWall, pendingRead, setPendingAttempt, leave, success, holding, reminder, chosen, receiptOffer: acceptedAttempt?.offer ?? null,
    confirmedGrant, granted, grantReadPending, setRetry, pendingPurchase, message, busy, checkAcceptedPurchase,
    startAgain, purchaseAccepted, notice, onRestore, label, cta, morph, action,
    forward, offerView, page, storeHasPlans, planRows, status, showing, trial,
    onSelect, unavailable, loading, ownPlan,
  };
}
