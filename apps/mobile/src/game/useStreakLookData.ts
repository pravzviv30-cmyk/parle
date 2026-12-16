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
  const [missions, setMissions] = useState<readonly MissionProgress[]>([]);
  const [checking, setChecking] = useState(false);
  const [heldBack, setHeldBack] = useState(false);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    // Null until the read answers: an unanswered week is never said as empty (FrenchLifeCard.tsx).
    void loadActivity({ strict: true }).then((activity) => { if (!cancelled) setWeek(rhythmSentence(calendarWeekFrom(activity, Date.now()))); }).catch(() => {});
    void Promise.all([loadMissionCompletions(), loadDeck()])
      .then(([completions, cards]) => { if (!cancelled) setMissions(missionStates(missionCompletionsFrom(completions), cards, Date.now())); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []));

  const screen = view === null ? null : streakScreenView(view, wanted ?? monthOf(view.today));
  const start = emptyJourney(missions, goalOf(profile), startAtOf(profile));
  const startFirst = () => {
    if (checking) return;
    setChecking(true);
    void recheck().then((answered) => {
      setChecking(false);
      const decision = tutorGate(answered);
      if (!decision.go) { setHeldBack(true); return; }
      setHeldBack(false);
      nav.navigate(decision.screen, { missionId: start.missionId, ...decision.params });
    }).catch(() => { setChecking(false); setHeldBack(true); });
  };

  return {
    read: view !== null ? 'ready' as const : failed ? 'unread' as const : 'loading' as const,
    screen, week, nudge, start: start.start, checking, heldBack,
    actions: {
      back, retry: refresh, startFirst,
      openPlans: () => nav.navigate('Wall', { entry: 'settings' }),
      month: (by: -1 | 1) => { if (screen) setWanted(shiftMonth(screen.month, by)); },
    },
  };
}

export type StreakLookData = ReturnType<typeof useStreakLookData>;
