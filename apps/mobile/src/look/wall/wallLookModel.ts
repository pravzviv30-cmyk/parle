/**
 * The plans wall in the new look (stage 6 S7b; boards Minutes and States).
 * Pure: it reads a slice of what `wall/useWallController.ts` returns and
 * decides which state is drawn, with which Cloud, and which ONE action is
 * filled. It buys, restores and grants nothing; the controller does, and the
 * token server enforces. Words come from wall/wallCopy.ts. Imports no React.
 */
import {
  PAYWALL_CHECK_AGAIN, PAYWALL_LOADING, PAYWALL_PENDING_TITLE, PAYWALL_START_AGAIN, PAYWALL_TRY_AGAIN,
  PAYWALL_UNAVAILABLE_BODY, PAYWALL_UNAVAILABLE_TITLE, PAYWALL_APPROVAL_TITLE, PAYWALL_APPROVAL_BODY,
  SUCCESS_FOOTNOTE, SUCCESS_START, SUCCESS_TITLE, WALL_DONE, WALL_LEAVE, YOURS_DECLINE, YOURS_SUB, YOURS_TITLE, unlockWith,
} from '../../wall/wallCopy.ts';
import type { WallEntry, WallPage } from '../../wall/wallPages.ts';
import type { CloudItem, CloudMood, CloudPose } from '../cloud/cloudModel.ts';
import { outOfTimeLook, type OutOfTimeLook } from '../plans/outOfTimeLook.ts';

/** What a tap asks the container to do; each maps to one controller call. */
export type WallAct = 'leave' | 'leavePractice' | 'speak' | 'forward' | 'retry' | 'recheckPending' | 'checkPurchase' | 'startAgain' | 'restore' | 'retryAllowance';
export type WallKind = 'account-changed' | 'checking' | 'status-unread' | 'success' | 'confirming' | 'pending' | 'loading' | 'unavailable'
  | 'yours' | 'out-of-time' | 'locked' | 'trial' | 'compare';

export type WallOfferWords = { headline: string; lead: string | null; billed: string; detail: string; disclosure: string; benefits: readonly string[] };

export type WallLookInput = {
  entry: WallEntry;
  /** Opened from a lock (a feature or Explore's collections). */
  locked: boolean;
  ownsWall: boolean;
  pendingRead: 'loading' | 'ready' | 'unread';
  /** The controller's success summary, drawn only beside a confirmed grant. */
  success: { body: string; rows: ReadonlyArray<{ key: string; value: string }> } | null;
  /** Whether the server has confirmed the entitlement (`confirmedGrant !== null`). */
  confirmedGrant: boolean;
  holding: boolean;
  granted: boolean;
  grantReadPending: boolean;
  pending: { deferred: boolean; detail?: string | null } | null;
  unavailable: boolean;
  loading: boolean;
  page: WallPage | undefined;
  /** The store offers this account a free trial on the chosen product. */
  trial: boolean;
  /** The controller's button words. */
  label: string;
  chosenName: string | null;
  ownPlan: boolean;
  busy: boolean;
  morph: 'idle' | 'busy' | 'done';
  offer: WallOfferWords | null;
  periods: ReadonlyArray<{ productId: string; label: string; chosen: boolean }>;
  tiers: ReadonlyArray<{ productId: string; label: string; chosen: boolean }>;
  account: { title: string; lines: readonly string[] } | null;
  brief: { title: string; line: string } | null;
  notice: { title: string | null; body: string; danger: boolean } | null;
  /** Passed in by a container outside look/ for the wall opened from a refusal. */
  outOfTime: { title: string; message: string } | null;
};

type Action = { label: string; act: WallAct; waiting?: boolean; disabled?: boolean };
export type WallLook = {
  kind: WallKind;
  /** Plans keep their close (P6); success has none. */
  close: boolean;
  title: string | null;
  line: string | null;
  cloud: { mood: CloudMood; pose: CloudPose; item?: CloudItem } | null;
  blocks: boolean;
  primary: Action | null;
  quiet: readonly Action[];
  /** A quiet text link for the store's restore. */
  restore: boolean;
  offer: WallOfferWords | null;
  notice: WallLookInput['notice'];
  selectionDisabled: boolean;
  summaryTone: 'sun' | null;
  rows: ReadonlyArray<{ key: string; value: string }>;
  footnote: string | null;
  outOfTime: OutOfTimeLook | null;
};

const BACK = 'Back to practice';
const blank = { title: null, line: null, blocks: false, quiet: [], restore: false, offer: null, notice: null, selectionDisabled: false, summaryTone: null, rows: [], footnote: null, outOfTime: null } as const;

/** The locked door's button before its plan name, read from the copy that writes it. */
const LOCKED_PREFIX = unlockWith('');
/** L1: the button names the plan chosen, never the locked door's own words. */
export function chooseLabel(label: string, name: string | null): string {
  return label.startsWith(LOCKED_PREFIX) ? `Choose ${name ?? label.slice(LOCKED_PREFIX.length)}` : label;
}
/** Compare plans says no saving (bn:249). */
export function withoutSaving(detail: string): string {
  return detail.replace(/\.\s*Save \d+%/, '');
}

export function wallLook(i: WallLookInput): WallLook {
  if (!i.ownsWall) return { ...blank, kind: 'account-changed', close: false, title: 'Speaking plans', line: 'The account changed. Open plans again from your profile.',
    cloud: { mood: 'calm', pose: 'stand' }, primary: { label: BACK, act: 'leave' } };
  if (i.pendingRead === 'loading') return { ...blank, kind: 'checking', close: false, title: 'Checking purchase status',
    line: 'Checking whether a purchase is already in progress on this phone.', cloud: { mood: 'think', pose: 'float' }, primary: null,
    quiet: [{ label: BACK, act: 'leavePractice' }] };
  if (i.pendingRead === 'unread') return { ...blank, kind: 'status-unread', close: false, title: 'Checking purchase status',
    line: 'Your purchase status on this phone could not be read. Try again before opening another store purchase.', cloud: { mood: 'oops', pose: 'sit' },
    primary: { label: 'Check purchase status again', act: 'recheckPending' }, quiet: [{ label: BACK, act: 'leavePractice' }] };
  if (i.granted && i.success !== null && i.confirmedGrant && !i.holding) return { ...blank, kind: 'success', close: false, title: SUCCESS_TITLE,
    line: i.success.body, cloud: { mood: 'proud', pose: 'hold', item: 'card' }, primary: { label: SUCCESS_START, act: 'speak' },
    summaryTone: 'sun', rows: i.success.rows, footnote: SUCCESS_FOOTNOTE };
  if (i.granted && !i.holding) return { ...blank, kind: 'confirming', close: false, title: 'Your purchase is confirmed',
    line: `${i.grantReadPending ? 'Checking your speaking allowance.' : 'We couldn’t read your speaking allowance.'} Your purchase or restore was confirmed. Please do not buy again. Free local practice is available while we check your plan.`,
    cloud: { mood: 'calm', pose: 'stand' }, primary: { label: 'Check my allowance again', act: 'retryAllowance', waiting: i.grantReadPending },
    quiet: [{ label: BACK, act: 'leavePractice' }] };
  if (i.pending !== null && !i.holding) {
    const deferred = i.pending.deferred;
    return { ...blank, kind: 'pending', close: true, title: deferred ? PAYWALL_APPROVAL_TITLE : PAYWALL_PENDING_TITLE,
      line: deferred ? `${PAYWALL_APPROVAL_BODY} Please do not buy again.` : 'A store purchase was started on this phone. Its matching paid plan has not been confirmed. Please do not buy again. Free local practice is available while confirmation catches up.',
      footnote: i.pending.detail ?? null, cloud: { mood: 'calm', pose: 'stand' },
      primary: { label: PAYWALL_CHECK_AGAIN, act: 'checkPurchase', waiting: i.busy }, quiet: [{ label: PAYWALL_START_AGAIN, act: 'startAgain' }] };
  }
  if (!i.holding && i.loading) return { ...blank, kind: 'loading', close: true, line: PAYWALL_LOADING, blocks: true, cloud: null, primary: null };
  if (!i.holding && i.unavailable) return { ...blank, kind: 'unavailable', close: true, title: PAYWALL_UNAVAILABLE_TITLE, line: PAYWALL_UNAVAILABLE_BODY,
    cloud: { mood: 'oops', pose: 'sit' }, primary: { label: PAYWALL_TRY_AGAIN, act: 'retry', waiting: i.busy },
    quiet: [{ label: YOURS_DECLINE, act: 'leavePractice' }], restore: true, notice: i.notice };

  if (i.page === 'yours') {
    // "Keep practising free" the same size as "See the plans" (bn:248), unless the one button already leaves.
    const quiet: Action[] = i.label === WALL_DONE ? [] : [{ label: YOURS_DECLINE, act: 'leave' }];
    const out = i.entry === 'refused' && i.outOfTime !== null ? outOfTimeLook({ words: i.outOfTime, paying: false }) : null;
    // Out of time: the card's heading and Cloud are the page's only ones, its filled button is the page's, and "See the plans" waits on the card.
    if (out) return { ...blank, kind: 'out-of-time', close: true, cloud: null,
      primary: { label: out.primary.label, act: out.primary.act === 'plans' ? 'forward' : 'leave' },
      outOfTime: i.label === WALL_DONE ? { ...out, quiet: null } : out };
    return { ...blank, kind: 'yours', close: true, title: YOURS_TITLE, line: YOURS_SUB,
      cloud: { mood: 'show', pose: 'sit' }, primary: { label: i.label, act: 'forward' }, quiet };
  }

  const kind: WallKind = i.trial ? 'trial' : i.locked ? 'locked' : 'compare';
  const cloud = kind === 'trial' ? { mood: 'wave', pose: 'walk' } as const : kind === 'locked' ? { mood: 'curious', pose: 'stand' } as const : { mood: 'curious', pose: 'sit' } as const;
  const offer = i.offer === null ? null : { ...i.offer, detail: withoutSaving(i.offer.detail) };
  const selectionDisabled = i.busy || i.holding;
  return { ...blank, kind, close: true, title: i.brief?.title ?? offer?.headline ?? null, line: i.brief?.line ?? null, cloud, offer,
    notice: i.notice, selectionDisabled,
    primary: { label: chooseLabel(i.label, i.chosenName), act: 'forward',
      disabled: selectionDisabled || i.ownPlan, waiting: i.morph === 'busy' || (i.busy && i.morph === 'idle') },
    quiet: [{ label: WALL_LEAVE, act: 'leave' }], restore: true };
}
