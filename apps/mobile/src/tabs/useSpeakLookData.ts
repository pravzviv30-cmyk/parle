/**
 * Speak's controller for the new look (stage 6, S3): the same reads, probe,
 * voice sample and starts as tabs/TutorTab.tsx, moved out of look/ because
 * they touch storage, stores, sign-in and the plan read (look/importBan).
 * No behaviour change: each block is the old tab's, line for line.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { memoryPaused } from '@luvani/brain/profile';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { missionStates, type MissionProgress } from '@luvani/core';
import { enterVoicePlayback } from '../sound/audioSession.ts';
import { useVoiceHold } from '../sound/useVoiceHold.ts';
import { startVoiceLine } from '../sound/voiceLine.ts';
import { WALK_AVAILABLE } from '../walk/observer.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { ownedReadStatus } from './ownedRead.ts';
import { outOfTimeCard } from '../empty/emptyStates.ts';
import { visibleFacts } from '../profile/memory.ts';
import { useLive } from '../app/LiveContext.tsx';
import { useAuth } from '../auth/useAuth.tsx';
import { useFeatureAccess } from '../access/useFeatureAccess.ts';
import { libraryRows } from '../look/explore/exploreModel.ts';
import { tapThrough } from '../access/featureAccess.ts';
import { fetchBillingStatus } from '../purchases/client.ts';
import { planStatusFor, type PlanStatusView } from '../purchases/planStatus.ts';
import { useProfile } from '../app/ProfileContext.tsx';
import { goalOf } from '../onboarding/goalLine.ts';
import { loadConversationPacks } from '../conversationPacks/store.ts';
import { loadPackMarks } from '../conversationPacks/marks.ts';
import { loadTopics } from '../topics/store.ts';
import { capabilitiesFor, type PlanTier } from '../purchases/capabilities.ts';
import { threadFrom, type Thread } from '../tutor/threads.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadScenarioProgress } from '../missions/progressStore.ts';
import { loadDeck } from '../review/store.ts';
import { practicePreferencesOf, startAtOf } from '../profile/practicePreferences.ts';
import { learningSuggestions } from '../main/learningSuggestions.ts';
import { tutorOrbState } from '../tutor/orbState.ts';
import { tutorGate } from '../tutor/gate.ts';
import { tutorNameOf } from '../tutor/tutorName.ts';
import { tutorVoiceOf } from '../tutor/tutorVoice.ts';
import { voiceSample } from '../tutor/voiceSamples.ts';
import { nextConversation } from '../tutor/nextConversation.ts';
import { prefersTyping } from '../profile/typing.ts';
import { avatarInitial } from '../profile/avatar.ts';
import { strictnessLabel } from '../tutor/strictness.ts';
import { paceOf } from '../tutor/pace.ts';
import { startModes, startNote, tutorCardFacts } from '../tutor/speakView.ts';
import { correctionsChip, lessHelp, minutesBand, modeChoice, paceChip, recommended, sampleCaption, speakSubtitle, starterScenes, talkChips, withAnswerMode, type AnswerMode } from '../tutor/speakTabView.ts';
import { localPracticeFor, offlineOffer } from '../practice/localPractice.ts';
import { DAILY_ITEMS } from '../daily/catalogue.ts';
import { TUTOR_DAILY_AUDIO } from '../daily/tutorAudioManifest.ts';

type Completion = { id: string; at: number; rung: number };

export function useSpeakLookData() {
  const focused = useIsFocused();
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const { live, recheck } = useLive();
  const { profile } = useProfile();
  const tutorName = tutorNameOf(profile);
  const voiceKey = tutorVoiceOf(profile);
  const card = tutorCardFacts(voiceKey);
  const modes = startModes(prefersTyping(profile));
  const [chosenMode, setChosenMode] = useState<AnswerMode | null>(null);
  const answer = modeChoice(chosenMode ?? modes.mode);
  const textMode = answer.textMode;
  const answered = (params: object): object => withAnswerMode(answer.key, params);

  const [heldBack, setHeldBack] = useState<{ textMode?: boolean } | null>(null);
  useEffect(() => { if (live) setHeldBack(null); }, [live]);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<readonly MissionProgress[]>(() => missionStates([], [], Date.now()));
  const [completions, setCompletions] = useState<readonly Completion[]>([]);
  const [historyStatus, setHistoryStatus] = useState<'loading' | 'ready' | 'unread'>('loading');
  const [historyReadOwner, setHistoryReadOwner] = useState(() => scopeGeneration());
  const [historyReadyOwner, setHistoryReadyOwner] = useState<number | null>(null);
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const pendingStart = useRef<object>({});
  const starting = useRef(false);
  const [thread, setThread] = useState<Thread | null>(null);
  const [plan, setPlan] = useState<{ tier: PlanTier; lapsed: boolean }>({ tier: 'unknown', lapsed: false });
  const [planView, setPlanView] = useState<PlanStatusView | null>(null);
  const [canStart, setCanStart] = useState<boolean | null>(null);
  const { user } = useAuth();
  const locks = useFeatureAccess(user?.id);

  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);
  useVoiceHold(status.playing);
  const [playing, setPlaying] = useState(false);
  const hearTicket = useRef(0);
  const focusedNow = useRef(focused);
  focusedNow.current = focused;
  useEffect(() => { if (status.didJustFinish) setPlaying(false); }, [status.didJustFinish]);
  useEffect(() => { if (!focused) { player.pause(); setPlaying(false); } }, [focused, player]);
  const hear = () => {
    const ticket = ++hearTicket.current;
    if (playing) { player.pause(); setPlaying(false); return; }
    setPlaying(true);
    startVoiceLine(enterVoicePlayback().catch(() => undefined), () => {
      if (ticket !== hearTicket.current || !focusedNow.current) return;
      player.replace(voiceSample(voiceKey));
      player.play();
    }, Platform.OS === 'web');
  };

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const scope = scopeGeneration();
      setHistoryReadOwner(scope);
      setHistoryReadyOwner(null);
      setHistoryStatus('loading');
      void Promise.all([loadMissionCompletions(), loadDeck(), loadScenarioProgress(), loadConversationPacks(), loadPackMarks(), loadTopics()])
        .then(([stored, deck, scenes, packs, marks, topics]) => {
          if (cancelled || scopeGeneration() !== scope) return;
          const progress = missionStates(missionCompletionsFrom(stored), deck, Date.now());
          setProgress(progress);
          setCompletions(stored);
          setThread(threadFrom({ records: scenes, progress, packs, marks, topics }));
          setHistoryReadyOwner(scope);
          setHistoryStatus('ready');
        })
        .catch(() => { if (!cancelled && scopeGeneration() === scope) setHistoryStatus('unread'); });
      return () => { cancelled = true; };
    }, [profile, historyAttempt]),
  );

  const open = (textMode: boolean | undefined, params: object = {}) => {
    if (checking) return;
    if (starting.current) return;
    starting.current = true;
    pendingStart.current = params;
    setChecking(true);
    void recheck()
      .then((answered) => {
        setChecking(false);
        starting.current = false;
        const decision = tutorGate(answered, textMode);
        if (!decision.go) { setHeldBack(decision.heldBack); return; }
        setHeldBack(null);
        nav.navigate(decision.screen, { ...params, ...decision.params });
      })
      .catch(() => {
        setChecking(false);
        starting.current = false;
        setHeldBack({ textMode });
      });
  };

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const scope = scopeGeneration();
      setCanStart(null);
      setPlan({ tier: 'unknown', lapsed: false });
      setPlanView(null);
      if (!live || user === null) { setPlanView(planStatusFor(null, Date.now())); return; }
      void fetchBillingStatus(user.id)
        .then((status) => {
          if (cancelled || scopeGeneration() !== scope) return;
          setCanStart(status === null ? null : status.canStart);
          setPlan(status === null ? { tier: 'unknown', lapsed: false } : { tier: status.plan, lapsed: status.lapsed });
          setPlanView(planStatusFor(status, Date.now()));
        })
        .catch(() => {});
      return () => { cancelled = true; };
    }, [live, user]),
  );

  const orb = tutorOrbState({ live, checking, canStart, outOfTime: planView?.known ? planView.outOfTime ?? null : null });
  const offlineShown = !live || heldBack !== null;
  const next = nextConversation(progress, thread, capabilitiesFor(plan.tier, plan.lapsed).continueArc, goalOf(profile), startAtOf(profile));
  const replay = lessHelp(completions, locks.access);
  const phrase = localPracticeFor(profile.tutorVoice, DAILY_ITEMS, TUTOR_DAILY_AUDIO);
  const history = ownedReadStatus(historyStatus, historyReadOwner, historyReadyOwner, scopeGeneration());

  return {
    history,
    initial: avatarInitial(profile.name),
    tutorName,
    subtitle: speakSubtitle(tutorName),
    checking,
    offlineShown,
    note: startNote(orb, offlineShown),
    rec: recommended(next),
    answer,
    correctionsChip: correctionsChip(strictnessLabel(profile)),
    paceChip: paceChip(tutorName, paceOf(profile)),
    scenes: starterScenes(progress),
    replay,
    talk: talkChips(learningSuggestions(practicePreferencesOf(profile)), { facts: visibleFacts(profile), paused: memoryPaused(profile.brain) }),
    // Speak's library (S3b): Explore is reached from here now; Prepare keeps its Max lock.
    library: libraryRows(tutorName, locks.access('realMoment') === 'locked'),
    tutor: { name: card.name, caption: sampleCaption(playing, card.signature), playing },
    minutes: minutesBand(planView),
    outOfTime: offlineShown ? null : outOfTimeCard(planView),
    // The café line under the away card, as LocalPracticeCard draws it (Starter only, F946).
    cafe: phrase !== null && offlineOffer(0) === 'cafe' ? { fr: phrase.fr ?? '', en: phrase.en } : null,
    walk: WALK_AVAILABLE,
    actions: {
      chooseMode: (key: AnswerMode) => setChosenMode(key),
      start: () => open(textMode, answered(next.params)),
      checkAgain: () => open(heldBack ? heldBack.textMode : textMode, heldBack ? pendingStart.current : answered(next.params)),
      reloadHistory: () => setHistoryAttempt((n) => n + 1),
      replay: () => { if (replay) tapThrough(locks.access, replay.feature, locks.open, () => open(textMode, answered(replay.params))); },
      talk: (params: object) => open(textMode, answered(params)),
      walk: () => open(false, { ...nextConversation(progress, null, false, goalOf(profile), startAtOf(profile)).params, walkMode: true }),
      tryCafe: () => { if (phrase !== null) nav.navigate('DailyPractice', { id: phrase.id, mode: 'shadowing' }); },
      hear,
      navigate: (screen: string, params?: object) => nav.navigate(screen, params),
    },
  };
}

export type SpeakLookData = ReturnType<typeof useSpeakLookData>;
