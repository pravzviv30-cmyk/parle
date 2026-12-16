/**
 * Subscription in the new look (stage 6 S7b, Account board). Pure: it reads
 * `subscriptionView`'s answer and what the store said, and decides the Cloud,
 * the rows and the one filled button. Unknown is never Free. Nothing here
 * buys, restores or grants; the container asks the store. Imports no React.
 */
import { COMPARE_PLANS_ROW, MANAGE_APPLE_ROW, NEXT_RENEWAL_ROW, PLAN_CHECKING, PLAN_RETRY, SEE_PLANS_ROW, CANCEL_FOOTER, SUBSCRIPTION_TITLE, type SubscriptionView } from '../../settings/profileView.ts';
import type { CloudItem, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export type SubscriptionAct = 'retry' | 'manage' | 'plans' | 'restore';
export type SubscriptionLookInput = {
  view: SubscriptionView;
  /** The store answered with a real product (`subscriptionGroup` non-null): its restore row's words (`RESTORE_ROW`), passed in by the container. */
  store: { restoreLabel: string } | null;
  /** What the store said after Manage or Restore, or its busy line. */
  storeLine: string | null;
};
export type SubscriptionLook = {
  kind: SubscriptionView['kind'];
  title: string;
  heading: string | null;
  body: string | null;
  band: string | null;
  /** Printed once (bn:251). */
  period: string | null;
  renewal: { key: string; value: string } | null;
  cloud: { mood: CloudMood; pose: CloudPose; item?: CloudItem } | null;
  blocks: boolean;
  primary: { label: string; act: SubscriptionAct } | null;
  rows: { label: string; act: SubscriptionAct }[];
  storeLine: string | null;
  footer: string | null;
};

export function subscriptionLook({ view, store, storeLine }: SubscriptionLookInput): SubscriptionLook {
  const restore = store ? [{ label: store.restoreLabel, act: 'restore' as const }] : [];
  const manage = store !== null && view.kind !== 'free' && view.kind !== 'checking' ? [{ label: MANAGE_APPLE_ROW, act: 'manage' as const }] : [];
  const plans = { label: view.kind === 'free' ? SEE_PLANS_ROW : COMPARE_PLANS_ROW, act: 'plans' as const };
  const common = { title: SUBSCRIPTION_TITLE, rows: [...manage, plans, ...restore], storeLine, footer: null, heading: null, body: null, band: null, period: null, renewal: null, blocks: false, primary: null };
  switch (view.kind) {
    case 'checking': return { ...common, kind: 'checking', body: PLAN_CHECKING, blocks: true, cloud: null };
    case 'unknown': return { ...common, kind: 'unknown', heading: view.title, body: view.body, cloud: { mood: 'oops', pose: 'sit' }, primary: { label: PLAN_RETRY, act: 'retry' } };
    case 'free': return { ...common, kind: 'free', heading: view.title, band: view.band, period: view.period, cloud: { mood: 'show', pose: 'sit' } };
    case 'paid': return { ...common, kind: 'paid', heading: view.title, band: view.band, period: view.minutes, renewal: { key: NEXT_RENEWAL_ROW, value: view.renewal },
      cloud: { mood: 'proud', pose: 'hold', item: 'card' }, footer: CANCEL_FOOTER };
  }
}
