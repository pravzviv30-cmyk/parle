/**
 * Postcards' reads for the new look (stage 6 S6), outside look/ for the import
 * ban. The same reads and account fence as `PostcardsScreen`, plus the retry
 * P1 asks for ("Read it again" re-runs the read).
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { missionStates } from '@luvani/core';
import { useAuth } from '../auth/useAuth.tsx';
import { loadMissionCompletions } from '../missions/store.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadDeck } from '../review/store.ts';
import { earnedPostcards } from '../recap/evidence.ts';
import { postcardIllustration } from '../recap/postcardArt.ts';
import type { IllustrationName } from '../art/flat/index.ts';
import { useBackToHome } from '../nav/useBackToHome.ts';
import { scopeGeneration } from '../storage/scope.ts';

export type PostcardCard = { id: string; title: string; line: string; at: number | null; art: IllustrationName };
export type PostcardsLookData = {
  read: 'loading' | 'failed' | 'ready';
  cards: readonly PostcardCard[];
  actions: { back: () => void; retry: () => void; choose: () => void; details: (id: string) => void };
};

export function usePostcardsLookData(): PostcardsLookData {
  const back = useBackToHome();
  const { user } = useAuth();
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const [cards, setCards] = useState<PostcardCard[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    const owner = scopeGeneration(); let live = true;
    setCards(null); setFailed(false);
    void Promise.all([loadMissionCompletions(), loadDeck()]).then(([completions, deck]) => {
      if (!live || owner !== scopeGeneration()) return;
      setCards(earnedPostcards(missionStates(missionCompletionsFrom(completions), deck, Date.now())).map((p) => ({
        id: p.mission.id, title: p.mission.titleEn, line: p.mission.earnedEn, at: p.lastFinishedAt, art: postcardIllustration(p.mission.id),
      })));
    }).catch(() => { if (live && owner === scopeGeneration()) setFailed(true); });
    return () => { live = false; };
  }, [user?.id, attempt]));
  return {
    read: failed ? 'failed' : cards === null ? 'loading' : 'ready',
    cards: cards ?? [],
    actions: {
      back,
      retry: () => setAttempt((n) => n + 1),
      choose: () => nav.navigate('Missions'),
      details: (id) => nav.navigate('Missions', { focus: id }),
    },
  };
}
