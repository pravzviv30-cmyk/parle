/**
 * Goal step's reads and its one write for the new look (stage 6 S6), outside
 * look/ for the import ban. The same reads, account fence, used-outside
 * report and read-back as `GoalStepScreen`, copied without a change of
 * behaviour; the step itself is still recorded by ConvoScreen.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { MISSIONS, type ConversationPack, type Mission } from '@luvani/core';
import { useProfile } from '../app/ProfileContext.tsx';
import { useAuth } from '../auth/useAuth.tsx';
import { loadConversationPacks } from '../conversationPacks/store.ts';
import { loadPracticeHistory } from '../practice/historyStore.ts';
import type { PracticeEvent } from '../practice/history.ts';
import { factKey } from '../profile/memory.ts';
import { scopeGeneration } from '../storage/scope.ts';
import type { RootStackParamList } from '../nav/types.ts';
import type { GoalStepEvent } from './model.ts';
import { loadGoalSteps, recordUsedOutside } from './store.ts';
import { goalTaskOf, missionOfTask, nextLine, nextTaskForGoal } from './next.ts';
import { goalRouteKey } from './rows.ts';
import { goalEvidence, type GoalTrailRow } from './evidence.ts';

export type GoalStepLookData = {
  goal: string | null;
  /** The suggested scene and its line, or null when the table has none. */
  suggestion: { mission: Mission; line: string } | null;
  read: 'loading' | 'unread' | 'loaded';
  trail: readonly GoalTrailRow[];
  reporting: string | null;
  refused: string | null;
  actions: { back: () => void; start: () => void; retry: () => void; openMemory: () => void; openConversation: (packId: string) => void; report: (row: GoalTrailRow) => void };
};

export function useGoalStepLookData(): GoalStepLookData {
  const nav = useNavigation<{ goBack: () => void; canGoBack: () => boolean; navigate: (screen: string, params?: object) => void }>();
  const route = useRoute<RouteProp<RootStackParamList, 'GoalStep'>>();
  const { profile } = useProfile();
  const { user } = useAuth();
  const routeKey = route.params?.key ?? '';
  const current = profile.learnerGoals.find((held) => goalRouteKey(held) === routeKey) ?? null;
  const goalKey = current === null ? '' : factKey(current);
  const [steps, setSteps] = useState<readonly GoalStepEvent[]>([]);
  const [packs, setPacks] = useState<readonly ConversationPack[]>([]);
  const [history, setHistory] = useState<readonly PracticeEvent[]>([]);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'unread'>('loading');
  const [readScope, setReadScope] = useState<{ generation: number; userId: string | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [reporting, setReporting] = useState<string | null>(null);
  const [refused, setRefused] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    const scope = scopeGeneration();
    const userId = user?.id ?? null;
    const sameAccount = (): boolean => !cancelled && scopeGeneration() === scope;
    setStatus('loading');
    setReadScope(null);
    void Promise.all([loadGoalSteps(), loadConversationPacks(), loadPracticeHistory()]).then(
      ([storedSteps, storedPacks, events]) => {
        if (!sameAccount()) return;
        setSteps(storedSteps); setPacks(storedPacks); setHistory(events);
        setReadScope({ generation: scope, userId });
        setStatus('loaded');
      },
      () => { if (sameAccount()) { setReadScope({ generation: scope, userId }); setStatus('unread'); } },
    );
    return () => { cancelled = true; };
  }, [attempt, user]));

  const next = nextTaskForGoal(current ?? '', { missions: MISSIONS });
  const mission = next === null ? null : missionOfTask(goalTaskOf(next.task));
  const visible = readScope?.generation === scopeGeneration() && readScope.userId === (user?.id ?? null) ? status : 'loading';

  const report = (row: GoalTrailRow) => {
    if (reporting !== null) return;
    setReporting(row.stepId);
    setRefused(null);
    const scope = scopeGeneration();
    void recordUsedOutside({ stepId: row.stepId, goalKey, at: Date.now() })
      .then(async (ack) => {
        if (scopeGeneration() !== scope) return;
        if (ack !== 'durable') { setRefused(row.stepId); return; }
        const stored = await loadGoalSteps();
        if (scopeGeneration() === scope) setSteps(stored);
      })
      .catch(() => {
        if (scopeGeneration() === scope) {
          setReadScope({ generation: scope, userId: user?.id ?? null });
          setStatus('unread');
          setRefused(row.stepId);
        }
      })
      .finally(() => setReporting(null));
  };

  return {
    goal: current,
    suggestion: next !== null && mission !== null ? { mission, line: nextLine(mission, next.fit) } : null,
    read: visible,
    trail: goalEvidence(goalKey, steps, packs, history, profile.learnerGoals),
    reporting, refused,
    actions: {
      back: () => (nav.canGoBack() ? nav.goBack() : nav.navigate('Tabs')),
      start: () => { if (next !== null && mission !== null) nav.navigate('Convo', { missionId: mission.id, goalRef: routeKey, goalTask: goalTaskOf(next.task) }); },
      retry: () => { setStatus('loading'); setAttempt((n) => n + 1); },
      openMemory: () => nav.navigate('TutorMemory'),
      openConversation: (packId) => nav.navigate('Conversations', { packId }),
      report,
    },
  };
}
