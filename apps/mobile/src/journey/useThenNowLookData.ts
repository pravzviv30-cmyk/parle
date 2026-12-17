/**
 * Then and now's reads for the new look (stage 6 S6), outside look/ for the
 * import ban. The same read, account fence and lock seam as `ThenNowScreen`,
 * plus the retry P1 asks for. Words only: the learner's voice is not stored.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { missionStates } from '@luvani/core';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { useFeatureAccess } from '../access/useFeatureAccess.ts';
import { requiredPlan, unlockPlanName } from '../access/featureAccess.ts';
import type { StoredCompletion } from './journeyView.ts';
import { thenNowView, type ThenNowRow } from './thenNowView.ts';

export type ThenNowLookData = {
  read: 'loading' | 'failed' | 'ready';
  rows: readonly ThenNowRow[];
  locked: boolean;
  plan: string;
  actions: { back: () => void; retry: () => void; openScene: (missionId: string) => void; openLock: () => void };
};

export function useThenNowLookData(): ThenNowLookData {
  const nav = useNavigation<{ goBack: () => void; canGoBack: () => boolean; navigate: (screen: string, params?: object) => void }>();
  const locks = useFeatureAccess();
  const [completions, setCompletions] = useState<readonly StoredCompletion[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let cancelled = false;
    const scope = scopeGeneration();
    setCompletions(null); setFailed(false);
    void loadMissionCompletions().then(
      (stored) => { if (!cancelled && scopeGeneration() === scope) setCompletions(stored); },
      () => { if (!cancelled && scopeGeneration() === scope) setFailed(true); },
    );
    return () => { cancelled = true; };
  }, [attempt]));
  const view = completions === null ? null : thenNowView({ progress: missionStates(missionCompletionsFrom(completions), [], Date.now()), completions, access: locks.access });
  return {
    read: failed ? 'failed' : view === null ? 'loading' : 'ready',
    rows: view?.rows ?? [],
    locked: view?.locked ?? false,
    plan: unlockPlanName(requiredPlan('thenAndNow')),
    actions: {
      back: () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs')),
      retry: () => setAttempt((n) => n + 1),
      openScene: (missionId) => nav.navigate('ScenePreview', { missionId }),
      openLock: () => locks.open('thenAndNow'),
    },
  };
}
