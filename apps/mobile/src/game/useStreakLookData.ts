/**
 * The Streak page's reads for the new look (stage 6 S6). Outside look/ because
 * it touches the game layer, storage and the account (look/importBan.test.ts).
 * The streak reads are `StreakScreen.tsx`'s, unchanged; the week sentence is
 * Profile's (`profile/FrenchLifeCard.tsx`: `calendarWeekFrom` and
 * `rhythmSentence`); the scene to start and its tutor check are Journey's
 * (`tabs/useJourneyLookData.ts`: `emptyJourney` and `tutorGate`).
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { missionStates, type MissionProgress } from '@luvani/core';

import { useLive } from '../app/LiveContext.tsx';
import { useProfile } from '../app/ProfileContext.tsx';
import { emptyJourney } from '../journey/journeyView.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { useBackToHome } from '../nav/useBackToHome.ts';
import { goalOf } from '../onboarding/goalLine.ts';
import { startAtOf } from '../profile/practicePreferences.ts';
import { loadActivity } from '../progress/activity.ts';
import { calendarWeekFrom, rhythmSentence } from '../progress/momentum.ts';
import { loadDeck } from '../review/store.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { useEveningNudge } from '../settings/useEveningNudge.ts';
import { tutorGate } from '../tutor/gate.ts';
import { useGame } from './GameProvider.tsx';
import { monthOf, shiftMonth, streakScreenView, type CalendarMonth } from './streakScreenView.ts';

export function useStreakLookData() {
  const back = useBackToHome();
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const { view, failed, refresh } = useGame();
  const [wanted, setWanted] = useState<CalendarMonth | null>(null);
  const nudge = useEveningNudge();
  const { profile } = useProfile();
  const { recheck } = useLive();
  const [week, setWeek] = useState<string | null>(null);
  // Null until the scene read answers: the first scene is never a guess.
  const [missions, setMissions] = useState<readonly MissionProgress[] | null>(null);
  const [missionsFailed, setMissionsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);
  const [heldBack, setHeldBack] = useState(false);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    // Journey's fence (tabs/useJourneyLookData.ts): a read answering after a
    // sign-out or account switch belongs to the account that asked.
    const scope = scopeGeneration();
    const sameAccount = (): boolean => !cancelled && scopeGeneration() === scope;
    setMissionsFailed(false);
    // Null until the read answers: an unanswered week is never said as empty (FrenchLifeCard.tsx).
    void loadActivity({ strict: true }).then((activity) => { if (sameAccount()) setWeek(rhythmSentence(calendarWeekFrom(activity, Date.now()))); }).catch(() => {});
    void Promise.all([loadMissionCompletions(), loadDeck()])
      .then(([completions, cards]) => { if (sameAccount()) setMissions(missionStates(missionCompletionsFrom(completions), cards, Date.now())); })
      .catch(() => { if (sameAccount()) setMissionsFailed(true); });
    return () => { cancelled = true; };
  }, [attempt]));

  const screen = view === null ? null : streakScreenView(view, wanted ?? monthOf(view.today));
  const start = missions === null ? null : emptyJourney(missions, goalOf(profile), startAtOf(profile));
  const currentScope = scopeGeneration();
  const owned = () => scopeGeneration() === currentScope;
  const startFirst = () => {
    if (checking || start === null || !owned()) return;
    setChecking(true);
    void recheck().then((answered) => { if (!owned()) return;
      setChecking(false);
      const decision = tutorGate(answered);
      if (!decision.go) { setHeldBack(true); return; }
      setHeldBack(false);
      nav.navigate(decision.screen, { missionId: start.missionId, ...decision.params });
    }).catch(() => { if (!owned()) return; setChecking(false); setHeldBack(true); });
  };

  return {
    read: view !== null ? 'ready' as const : failed ? 'unread' as const : 'loading' as const,
    screen, week, nudge, start: start?.start ?? null, missionsFailed, checking, heldBack,
    actions: {
      back, retry: refresh, startFirst,
      retryScenes: () => setAttempt((n) => n + 1),
      openPlans: () => nav.navigate('Wall', { entry: 'settings' }),
      month: (by: -1 | 1) => { if (screen) setWanted(shiftMonth(screen.month, by)); },
    },
  };
}

export type StreakLookData = ReturnType<typeof useStreakLookData>;
