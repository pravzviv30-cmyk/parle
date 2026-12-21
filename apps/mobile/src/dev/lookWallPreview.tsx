/** The plans wall, out of time and Subscription in the new look, on fixtures (stage 6 S7b): no store, no network, no navigation. */
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { WallBody } from '../look/wall/WallView.tsx';
import { wallLook, type WallLookInput } from '../look/wall/wallLookModel.ts';
import { PAYWALL_RESTORE_NONE_BODY, PAYWALL_RESTORE_NONE_TITLE, PLAN_YOURS, WALL_DONE, WALL_READY } from '../wall/wallCopy.ts';
import { OutOfTimeCard } from '../look/plans/OutOfTimeCard.tsx';
import { outOfTimeLook } from '../look/plans/outOfTimeLook.ts';
import { SubscriptionBody } from '../look/settings/SubscriptionView.tsx';
import { subscriptionLook, type SubscriptionLookInput } from '../look/settings/subscriptionLookModel.ts';

const plans: WallLookInput = {
  entry: 'settings', locked: false, ownsWall: true, pendingRead: 'ready', success: null, confirmedGrant: false, holding: false,
  granted: false, grantReadPending: false, pending: null, unavailable: false, loading: false, page: 'plans', trial: false,
  label: 'Subscribe', chosenName: 'Core', ownPlan: false, busy: false, morph: 'idle',
  offer: { headline: 'Keep speaking with Luvani', lead: null, billed: '£99.99 a year', detail: 'About £8.33 a month. Save 33%', disclosure: 'Renews automatically until you cancel in Apple Subscriptions.', benefits: ['Every scene, again and again', 'Open conversation with your tutor', 'Fresh live minutes each month'] },
  periods: [{ productId: 'core.year', label: 'Yearly', chosen: true }, { productId: 'core.month', label: 'Monthly', chosen: false }],
  tiers: [{ productId: 'core.year', label: 'Core', chosen: true }, { productId: 'max.year', label: 'Max', chosen: false }],
  account: { title: 'Free', lines: ['One free 10-minute conversation a week.'] }, brief: null, notice: null, outOfTime: null,
};
const none = { act: () => {}, select: () => {}, terms: () => {}, policy: () => {} };
const wall = (input: WallLookInput) => () => <WallBody state={wallLook(input)} input={input} actions={none} />;
const words = { title: 'Speaking time used for now', message: 'Your speaking time is used for now. Practice and review still work offline.' };
const out = (paying: boolean) => () => <View style={{ padding: 20 }}><OutOfTimeCard look={outOfTimeLook({ words, paying })} onAct={() => {}} /></View>;
const sub = (input: SubscriptionLookInput) => () => <SubscriptionBody state={subscriptionLook(input)} onBack={() => {}} onAct={() => {}} />;
const store = { restoreLabel: 'Restore purchases' };

export const WALL_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-wall-yours': { label: 'Plans: what stays yours', render: wall({ ...plans, page: 'yours', label: 'See the plans' }) },
  'look-wall-locked': { label: 'Plans: opened from a lock', render: wall({ ...plans, entry: 'locked', locked: true, label: 'Unlock with Max', chosenName: 'Max', brief: { title: 'Rehearse before you go', line: 'Max lets you rehearse any scene.' } }) },
  'look-wall-trial': { label: 'Plans: the first week free', render: wall({ ...plans, trial: true, label: 'Start my free week', offer: { ...plans.offer!, headline: 'Try Core free for 7 days', lead: 'Free for 7 days, then ' } }) },
  'look-wall-compare': { label: 'Plans: compare plans', render: wall(plans) },
  'look-wall-status-unread': { label: 'Plans: purchase status not read', render: wall({ ...plans, pendingRead: 'unread' }) },
  'look-wall-checking': { label: 'Plans: checking purchase status', render: wall({ ...plans, pendingRead: 'loading' }) },
  'look-wall-loading': { label: 'Plans: loading the offer', render: wall({ ...plans, loading: true }) },
  'look-wall-unavailable': { label: 'Plans: could not load plans', render: wall({ ...plans, unavailable: true }) },
  'look-wall-unavailable-restore': { label: 'Plans: unavailable after restore', render: wall({
    ...plans, unavailable: true, page: undefined, offer: null,
    notice: { title: PAYWALL_RESTORE_NONE_TITLE, body: PAYWALL_RESTORE_NONE_BODY, danger: false },
  }) },
  'look-wall-purchase-held': { label: 'Plans: holding the purchase check', render: wall({ ...plans, holding: true, morph: 'done', label: WALL_READY }) },
  'look-wall-current-plan': { label: 'Plans: current plan', render: wall({ ...plans, ownPlan: true, label: PLAN_YOURS, account: { title: 'Core', lines: [] } }) },
  'look-wall-pending': { label: 'Plans: waiting for confirmation', render: wall({ ...plans, pending: { deferred: false } }) },
  'look-wall-success': { label: 'Plans: you’re all set', render: wall({ ...plans, granted: true, confirmedGrant: true, success: { body: 'Core is yours: 180 minutes of speaking time every 30 days.', rows: [{ key: 'Plan', value: 'Core' }, { key: 'Speaking time', value: '180 min' }] } }) },
  'look-wall-out-of-time': { label: 'Plans: out of time (refused)', render: wall({ ...plans, entry: 'refused', page: 'yours', label: 'See the plans', outOfTime: words }) },
  'look-wall-out-of-time-no-store': { label: 'Plans: out of time with no offers', render: wall({
    ...plans, entry: 'refused', page: 'yours', label: WALL_DONE, offer: null, outOfTime: words,
  }) },
  'look-outoftime-free': { label: 'Out of time: free', render: out(false) },
  'look-outoftime-paying': { label: 'Out of time: paying learner', render: out(true) },
  'look-subscription-free': { label: 'Subscription: Free', render: sub({ view: { kind: 'free', title: 'Free', period: 'Your next free conversation is ready Friday.', band: 'Plenty left' }, store, storeLine: null }) },
  'look-subscription-core-restore-failed': { label: 'Subscription: Core, a restore failed', render: sub({ view: { kind: 'paid', title: 'Core', band: 'Plenty left', minutes: 'Fresh minutes on 3 January.', renewal: 'Renews 3 January' }, store, storeLine: 'The store could not finish that just now. Nothing was changed, and you can try later.' }) },
  'look-subscription-unknown': { label: 'Subscription: could not check', render: sub({ view: { kind: 'unknown', title: 'We couldn’t check your plan', body: 'Your saved learning is safe. Check your connection and try again.' }, store, storeLine: null }) },
  'look-subscription-checking': { label: 'Subscription: checking', render: sub({ view: { kind: 'checking' }, store: null, storeLine: null }) },
};
