/**
 * The container for Subscription in the new look (stage 6 S7b): it reads and
 * asks exactly what `SubscriptionScreen.tsx` reads and asks (the plan on focus,
 * the store's offering and renewal, Manage and Restore through the store), so
 * `look/settings/SubscriptionView.tsx` only draws. Display and store requests
 * only: nothing here grants or decides whether a session may start.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useAuth } from '../auth/useAuth.tsx';
import { purchases, type StoreOffering } from '../purchases/adapter.ts';
import { restorePurchases } from '../purchases/restore.ts';
import { PURCHASE_TROUBLE, RESTORE_BUSY } from '../purchases/paywallView.ts';
import { RESTORE_ROW, subscriptionGroup } from '../purchases/subscription.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { subscriptionView } from './profileView.ts';
import { restoreResult } from './subscriptionRestore.ts';
import { usePlanStatus } from './usePlanStatus.ts';
import { useStoreRenewal } from './useStoreRenewal.ts';
import type { SubscriptionLookInput } from '../look/settings/subscriptionLookModel.ts';

export function useSubscriptionLookData(): { input: SubscriptionLookInput; retry: () => void; manage: () => void; restore: () => void } {
  const { user } = useAuth();
  const plan = usePlanStatus();
  const [offering, setOffering] = useState<StoreOffering | null>(null);
  const renewal = useStoreRenewal(plan.status, offering);
  const [busy, setBusy] = useState<'none' | 'manage' | 'restore'>('none');
  const [message, setMessage] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    if (user) void purchases.offering(user.id).then((next) => { if (!cancelled) setOffering(next); }).catch(() => { /* No store, no store rows. */ });
    return () => { cancelled = true; };
  }, [user]));

  const ask = (action: 'manage' | 'restore') => {
    if (!user || busy !== 'none') return;
    const owner = scopeGeneration();
    setBusy(action);
    setMessage(null);
    const asked: Promise<string | null> = action === 'manage'
      ? purchases.manage(user.id).then((result) => (result.ok || result.cancelled ? null : PURCHASE_TROUBLE))
      : restorePurchases(user.id).then((outcome) => {
        const result = restoreResult(outcome);
        if (result.refreshPlan && owner === scopeGeneration()) plan.retry();
        return result.message;
      });
    void asked
      .then((next) => { if (owner === scopeGeneration()) setMessage(next); })
      .catch(() => { if (owner === scopeGeneration()) setMessage(PURCHASE_TROUBLE); })
      .finally(() => { if (owner === scopeGeneration()) setBusy('none'); });
  };

  const store = offering === null || subscriptionGroup(offering) === null ? null : { restoreLabel: RESTORE_ROW };
  return {
    input: { view: subscriptionView(plan.view, renewal), store, storeLine: busy === 'restore' ? RESTORE_BUSY : message },
    retry: plan.retry, manage: () => ask('manage'), restore: () => ask('restore'),
  };
}
