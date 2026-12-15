/**
 * What the new-look Profile reads (stage 6 S3). The same calls `ProfileTab.tsx`
 * makes, kept outside `look/` because they reach stores (look/importBan.test.ts).
 * No behaviour change: the plan, the locks, the evidence, the name and the
 * tutor's voice, and the one sample player of the voice sheet.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { missionStates } from '@luvani/core';
import { enterVoicePlayback } from '../sound/audioSession.ts';
import { useVoiceHold } from '../sound/useVoiceHold.ts';
import { startVoiceLine } from '../sound/voiceLine.ts';
import { usePlanStatus } from '../settings/usePlanStatus.ts';
import { initialOf, learningPreferencesSummary, learningSince, planCard, profileStats, savedCount, soundsLine, stageWordOf } from '../settings/profileView.ts';
import { useProfile } from '../app/ProfileContext.tsx';
import { practicePreferencesOf } from '../profile/practicePreferences.ts';
import type { Placement } from '../onboarding/placement.ts';
import { withName, withTutorVoice } from '../profile/store.ts';
import { dailyGoalOf } from '../profile/dailyGoal.ts';
import { useGame, useLevel, useStreak, useXp } from '../game/GameProvider.tsx';
import { paceOf } from '../tutor/pace.ts';
import { strictnessOf } from '../tutor/strictness.ts';
import { tutorNameOf } from '../tutor/tutorName.ts';
import { nextSample, tutorVoiceOf, type TutorVoiceKey } from '../tutor/tutorVoice.ts';
import { voiceSample } from '../tutor/voiceSamples.ts';
import { stagesFrom } from '../journey/journeyView.ts';
import { useFeatureAccess } from '../access/useFeatureAccess.ts';
import { contactRow } from '../legal/company.ts';
import { loadDeck } from '../review/store.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadSoundChecks } from '../soundcheck/store.ts';
import { soundJourney } from '../soundcheck/journey.ts';
import { scopeGeneration } from '../storage/scope.ts';
import type { ProfileInput } from '../look/profile/profileModel.ts';

export function useProfileLookData() {
  const { profile, update } = useProfile();
  const level = useLevel();
  const xp = useXp();
  const streak = useStreak();
  const game = useGame();
  const plan = usePlanStatus();
  const locks = useFeatureAccess();
  const evidence = useProfileEvidence(practicePreferencesOf(profile).placement ?? null);
  const tutor = tutorNameOf(profile);
  const planView = planCard(plan.view, game.view?.protection?.cap ?? null);
  const input: ProfileInput = {
    name: profile.name ?? null,
    since: learningSince(profile.onboardedAt),
    initial: initialOf(profile.name),
    stats: profileStats({ stage: evidence.stage, level: level?.level ?? null, xpTotal: xp?.total ?? null, streak: streak?.current ?? null }),
    plan: planView,
    tutor,
    preferences: learningPreferencesSummary({ dailyGoalMin: dailyGoalOf(profile), strictness: strictnessOf(profile), slow: paceOf(profile) === 'slow' }),
    memoryLocked: locks.access('tutorMemory') === 'locked',
    soundsLocked: locks.access('sounds') === 'locked',
    sounds: soundsLine(evidence.soundJourney),
    saved: savedCount(evidence.saved),
    help: contactRow() !== null,
  };
  return {
    input,
    planTarget: planView.target,
    hasSoundJourney: evidence.soundJourney,
    locks,
    name: profile.name ?? '',
    saveName: (next: string) => update(withName(profile, next)),
    voice: tutorVoiceOf(profile),
    chooseVoice: (key: TutorVoiceKey) => update(withTutorVoice(profile, key)),
  };
}

/** The voice sheet's one sample player, as `ProfileTab.tsx` runs it (F304, F305, F723). */
export function useVoiceSample() {
  const [playing, setPlaying] = useState<TutorVoiceKey | null>(null);
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);
  useVoiceHold(status.playing);
  const ticket = useRef(0);
  const hear = useCallback((key: TutorVoiceKey) => {
    const next = nextSample(playing, key);
    setPlaying(next);
    const mine = ++ticket.current;
    if (next === null) { player.pause(); return; }
    startVoiceLine(enterVoicePlayback().catch(() => undefined), () => {
      if (mine !== ticket.current) return;
      player.replace(voiceSample(next));
      player.play();
    }, Platform.OS === 'web');
  }, [playing, player]);
  const stop = useCallback(() => { ticket.current += 1; player.pause(); setPlaying(null); }, [player]);
  useEffect(() => { if (status.didJustFinish) setPlaying(null); }, [status.didJustFinish]);
  return { playing, hear, stop };
}

/** Copied from `ProfileTab.tsx` useProfileEvidence, unchanged. */
function useProfileEvidence(placement: Placement | null): { stage: string | null; saved: number; soundJourney: boolean } {
  const focused = useIsFocused();
  const [read, setRead] = useState<{ stage: string | null; saved: number; soundJourney: boolean }>({ stage: null, saved: 0, soundJourney: false });
  useEffect(() => {
    if (!focused) return;
    let cancelled = false;
    const scope = scopeGeneration();
    void Promise.all([loadMissionCompletions(), loadDeck(), loadSoundChecks()]).then(
      ([completions, deck, checks]) => {
        if (cancelled || scope !== scopeGeneration()) return;
        const now = Date.now();
        const missions = missionStates(missionCompletionsFrom(completions), deck, now);
        setRead({
          stage: stageWordOf(stagesFrom(missions, placement)),
          saved: deck.filter((card) => card.kind !== 'phoneme').length,
          soundJourney: soundJourney(checks, now) !== null,
        });
      },
      () => {},
    );
    return () => { cancelled = true; };
  }, [focused, placement]);
  return read;
}
