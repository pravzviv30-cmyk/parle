/**
 * Your week's reads for the new look (stage 6 S6), outside look/ for the
 * import ban. The same reads, account fence and retry as `WeekWrappedScreen`,
 * copied without a change of behaviour.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { missionStates } from '@luvani/core';
import { useAuth } from '../auth/useAuth.tsx';
import { loadHistory } from './store.ts';
import { loadActivity } from './activity.ts';
import { hasStory, storyFrom, type WeekStory } from './story.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadDeck } from '../review/store.ts';
import { loadConversationPacks } from '../conversationPacks/store.ts';
import { nextTimeLine } from '../live/keepsake.ts';
import { useProfile } from '../app/ProfileContext.tsx';
import { goalOf } from '../onboarding/goalLine.ts';
import { startAtOf } from '../profile/practicePreferences.ts';
import { useBackToHome } from '../nav/useBackToHome.ts';
import { scopeGeneration } from '../storage/scope.ts';

export type WeekLookData = {
  read: 'loading' | 'failed' | 'ready';
  story: boolean;
  sentences: readonly string[];
  next: string | null;
  page: number;
  actions: { back: () => void; retry: () => void; choose: () => void; setPage: (page: number) => void };
};

export function useWeekLookData(): WeekLookData {
  const back = useBackToHome();
  const { user } = useAuth();
  const nav = useNavigation<{ navigate: (screen: string) => void }>();
  const [model, setModel] = useState<{ story: WeekStory; next: string | null } | null>(null);
  const [page, setPage] = useState(0);
  const profile = useProfile().profile;
  const goal = goalOf(profile);
  const startAt = startAtOf(profile);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [readOwner, setReadOwner] = useState(() => scopeGeneration());
  useFocusEffect(useCallback(() => {
    const owner = scopeGeneration(); let live = true;
    setReadOwner(owner);
    setModel(null); setFailed(false); setPage(0);
    void Promise.all([loadHistory(), loadActivity({ strict: true }), loadConversationPacks(), loadMissionCompletions(), loadDeck()]).then(([sessions, activity, packs, completions, deck]) => {
      if (!live || owner !== scopeGeneration()) return;
      const now = Date.now();
      setModel({ story: storyFrom({ sessions, activity, packs, completions, now }), next: nextTimeLine(missionStates(missionCompletionsFrom(completions), deck, now), goal, startAt) });
    }).catch(() => { if (live && owner === scopeGeneration()) setFailed(true); });
    return () => { live = false; };
  }, [user?.id, attempt, goal, startAt]));
  const current = readOwner === scopeGeneration();
  return {
    read: current && failed ? 'failed' : current && model ? 'ready' : 'loading',
    story: current && model !== null && hasStory(model.story),
    sentences: model?.story.sentences ?? [],
    next: model?.next ?? null,
    page,
    actions: { back, retry: () => setAttempt((n) => n + 1), choose: () => nav.navigate('Missions'), setPage },
  };
}
