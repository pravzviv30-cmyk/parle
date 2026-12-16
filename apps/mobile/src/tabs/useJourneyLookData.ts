/**
 * Journey's reads for the new look (stage 6 S3), outside look/ because they
 * touch storage, analytics and the account (look/importBan.test.ts). The same
 * reads, account fence, product event, pack refresh, lock seam and gated first
 * start as `MyFrenchTab`, copied without a change of behaviour; it returns
 * journeyView's own view models for the look to draw.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { DAILY_SCENARIOS, MISSIONS, missionStates, suggestedMission, type ConversationPack, type DailyScenario, type MissionProgress, type ReviewCard } from '@luvani/core';

import { storyFrom, hasStory, type WeekStory } from '../progress/story.ts';
import { loadHistory } from '../progress/store.ts';
import { reflectionFrom } from '../progress/reflection.ts';
import { earnedPostcards } from '../recap/evidence.ts';
import { loadDeck } from '../review/store.ts';
import { loadTopics } from '../topics/store.ts';
import { loadActivity } from '../progress/activity.ts';
import { calendarWeekFrom, rhythmSentence, type WeekDay } from '../progress/momentum.ts';
import { evidenceFrom } from '../progress/evidence.ts';
import { savedSituations } from '../bookmarks/view.ts';
import { loadBookmarks } from '../bookmarks/store.ts';
import { buildPhrasebook } from '../phrases/phrasebook.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { trackProductEvent } from '../analytics/track.ts';
import { useAuth } from '../auth/useAuth.tsx';
import { useFeatureAccess } from '../access/useFeatureAccess.ts';
import { requiredPlan, unlockPlanName, type LockedFeature } from '../access/featureAccess.ts';
import { useLive } from '../app/LiveContext.tsx';
import { loadConversationPacks, refreshConversationPacks } from '../conversationPacks/store.ts';
import { myFrenchFrom } from '../myfrench/model.ts';
import { isFirstVisit, soundsMapFrom } from '../myfrench/notebook.ts';
import { progressRows, type ProgressRow as LedgerRowView } from '../myfrench/progressRows.ts';
import { allConversations, type HistoryItem } from '../myfrench/recentConversations.ts';
import { loadPracticeHistory } from '../practice/historyStore.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { legacyMarkItems } from '../practice/history.ts';
import { loadPackMarks } from '../conversationPacks/marks.ts';
import { loadSoundChecks } from '../soundcheck/store.ts';
import type { SoundCheckEvidence } from '../soundcheck/model.ts';
import { soundJourney } from '../soundcheck/journey.ts';
import { useProfile } from '../app/ProfileContext.tsx';
import { practicePreferencesOf, startAtOf } from '../profile/practicePreferences.ts';
import { avatarInitial } from '../profile/avatar.ts';
import { goalOf } from '../onboarding/goalLine.ts';
import { goalRouteKey, goalRows } from '../goals/rows.ts';
import { ownedReadStatus } from './ownedRead.ts';
import { useGame, useLevel, useMinutesPractised, usePractisedMs, useStreak, useXp } from '../game/GameProvider.tsx';
import { savedPhraseCount } from '../practice/savedPhrases.ts';
import { tutorGate } from '../tutor/gate.ts';
import {
  canDoView, collectionTiles, emptyJourney, headerStats, helpView, isEmptyJourney, levelHeader, progressRowsView,
  soundsView, stagesFrom, thenNowCard, weekView, yourFrenchView, type JourneyRoute,
} from '../journey/journeyView.ts';
import type { JourneySection } from '../look/journey/journeyModel.ts';

export function useJourneyLookData() {
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const { user, adapter } = useAuth();
  const locks = useFeatureAccess(user?.id);
  const { recheck } = useLive();
  const { profile } = useProfile();
  const game = useGame();
  const run = useStreak();
  const xpLevel = useLevel();
  const minutes = useMinutesPractised();
  const practisedMs = usePractisedMs();
  const xp = useXp();
  const [deck, setDeck] = useState<readonly ReviewCard[]>([]);
  const [missions, setMissions] = useState<readonly MissionProgress[]>([]);
  const [completions, setCompletions] = useState<readonly { id: string; at: number; rung: number }[]>([]);
  const [packs, setPacks] = useState<ConversationPack[]>([]);
  const [suggested, setSuggested] = useState<MissionProgress | null>(null);
  const [saved, setSaved] = useState<readonly DailyScenario[]>([]);
  const [checks, setChecks] = useState<readonly SoundCheckEvidence[]>([]);
  const [history, setHistory] = useState<readonly HistoryItem[]>([]);
  const [story, setStory] = useState<WeekStory>({ sentences: [] });
  // S6, change 7: the habit line is the week's (Monday-first, a fresh start each week), never a loss line.
  const [weekDays, setWeekDays] = useState<readonly WeekDay[] | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unread'>('loading');
  const [readOwner, setReadOwner] = useState(() => scopeGeneration());
  const [readyOwner, setReadyOwner] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [hasWeek, setHasWeek] = useState(false);
  const [checking, setChecking] = useState(false);
  const [heldBack, setHeldBack] = useState(false);
  const [badges, setBadges] = useState(false);
  useFocusEffect(useCallback(() => () => setBadges(false), []));

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    const scope = scopeGeneration();
    const sameAccount = (): boolean => !cancelled && scopeGeneration() === scope;
    setReadOwner(scope); setReadyOwner(null); setStatus('loading');
    setMissions([]); setCompletions([]); setDeck([]); setPacks([]); setSaved([]); setChecks([]); setHistory([]); setStory({ sentences: [] }); setWeekDays(null); setHeldBack(false);
    void Promise.all([loadMissionCompletions(), loadDeck(), loadTopics(), loadActivity({ strict: true }), loadBookmarks(), loadSoundChecks({ strict: true }), loadHistory(), loadConversationPacks(), loadPracticeHistory(), loadPackMarks()]).then(
      ([completions, cards, topics, activity, bookmarks, soundChecks, sessions, packs, events, marks]) => {
        if (!sameAccount()) return;
        const at = Date.now();
        const nextMissions = missionStates(missionCompletionsFrom(completions), cards, at);
        const week = storyFrom({ sessions, activity, packs, completions, now: at });
        setDeck(cards); setPacks(packs); setStory(week); setHasWeek(hasStory(week)); setMissions(nextMissions); setCompletions(completions);
        setSuggested(suggestedMission(nextMissions)); setSaved(savedSituations(bookmarks, DAILY_SCENARIOS)); setChecks(soundChecks);
        setHistory([...events, ...legacyMarkItems(marks)]); setWeekDays(calendarWeekFrom(activity, at)); setReadyOwner(scope); setStatus('ready');
        const nextEvidence = evidenceFrom({ missions: nextMissions, book: buildPhrasebook(cards, topics, at), activity });
        void trackProductEvent({ name: 'my_french_opened', properties: { situationsDone: nextEvidence.situations, linesKept: nextEvidence.lines } });
      },
      () => { if (sameAccount()) setStatus('unread'); },
    );
    setHasWeek(false);
    if (user) {
      void refreshConversationPacks(user, adapter).then((result) => {
        if (!sameAccount() || !result.ok) return;
        setPacks(result.packs);
        void loadDeck().then((cards) => { if (sameAccount()) setDeck(cards); }).catch(() => {});
      });
    }
    return () => { cancelled = true; };
  }, [user, adapter, attempt]));

  const now = Date.now();
  const model = myFrenchFrom({ deck, missions, saved, packs, suggested, now });
  const firstVisit = isFirstVisit({ progress: missions, deck, checks, packs: packs.length });
  const journey = soundJourney(checks, now);
  const conversations = allConversations({ packs, events: history });
  const kept = { phrases: savedPhraseCount(deck), conversations: conversations.length };
  const rows = progressRows({ phrases: kept.phrases, sounds: soundsMapFrom(checks, now).show, conversations: kept.conversations, goals: goalRows(profile.learnerGoals, MISSIONS), saved: model.saved });
  const currentScope = scopeGeneration();
  const renderStatus = ownedReadStatus(status, readOwner, readyOwner, currentScope);
  const empty = renderStatus === 'ready' && isEmptyJourney(firstVisit, completions);
  const owned = () => scopeGeneration() === currentScope;

  const stages = stagesFrom(missions, practicePreferencesOf(profile).placement ?? null);
  const level = levelHeader(xpLevel, xp?.total ?? 0);
  const stats = headerStats({ daysInARow: run === null ? null : run.current, minutes, measuredMs: practisedMs, phrases: kept.phrases });
  const canDo = canDoView({ progress: missions, completions, now, access: locks.access });
  const thenNow = thenNowCard(completions, locks.access);
  const yourFrench = yourFrenchView({ deck, checks, progress: missions, completions, now, access: locks.access });
  const help = helpView({ completions, story, now, access: locks.access });
  const sounds = soundsView({ checks, now, hasJourney: journey !== null, access: locks.access });
  const progress = progressRowsView({ brain: profile.brain, deck, now, access: locks.access });
  const week = weekView(reflectionFrom({ story, recent: conversations, checks, progress: missions, now }), locks.access);
  const tiles = collectionTiles({ postcards: earnedPostcards(missions).length, badges: game.view?.badges.length ?? 0 });
  const start = emptyJourney(missions, goalOf(profile), startAtOf(profile));

  // Each section's lock, with the plan that opens it named as every other screen names it.
  const plan = (feature: LockedFeature) => unlockPlanName(requiredPlan(feature));
  const section = (key: JourneySection['key'], v: { locked: boolean; teaser: string | null; feature: LockedFeature } | null): JourneySection[] =>
    v === null ? [] : [{ key, locked: v.locked, teaser: v.teaser, feature: v.feature, plan: plan(v.feature) }];
  const frenchParts = [yourFrench.phrases, yourFrench.sounds].filter((p): p is NonNullable<typeof p> => p !== null && p.locked);
  const sections: JourneySection[] = [
    ...(yourFrench.open.length > 0 || yourFrench.forward !== null ? [{ key: 'yourFrench' as const, locked: false, teaser: null, feature: 'fullJourney', plan: '' }] : []),
    ...frenchParts.flatMap((p) => section('yourFrench', p)),
    ...section('progress', progress),
    ...((canDo.rows.length > 0 || canDo.teaser !== null) ? section('canDo', canDo) : []),
    ...section('thenNow', thenNow),
    ...section('help', help),
    ...section('sounds', sounds),
    ...section('week', week),
  ];

  const go = (route: JourneyRoute) => { if (owned()) nav.navigate(route.screen, 'params' in route ? route.params : undefined); };
  const startFirst = () => {
    if (checking || !owned()) return;
    setChecking(true);
    void recheck().then((answered) => {
      if (!owned()) return;
      setChecking(false);
      const decision = tutorGate(answered);
      if (!decision.go) { setHeldBack(true); return; }
      setHeldBack(false);
      nav.navigate(decision.screen, { missionId: start.missionId, ...decision.params });
    }).catch(() => { if (!owned()) return; setChecking(false); setHeldBack(true); });
  };
  const openLedger = (row: LedgerRowView) => {
    if (row.kind === 'phrases') nav.navigate('Phrasebook');
    else if (row.kind === 'sounds') nav.navigate(journey !== null ? 'SoundJourney' : 'SoundCheck', journey === null ? { missionId: suggested?.mission.id } : undefined);
    else if (row.kind === 'conversations') nav.navigate('Conversations');
    else if (row.kind === 'goal') nav.navigate('GoalStep', { key: goalRouteKey(row.title) });
    else nav.navigate('Convo', { seedTopic: row.seedTopic });
  };

  return {
    read: renderStatus, empty, sections, initial: avatarInitial(profile.name),
    band: { eyebrow: renderStatus === 'ready' && !empty ? stages.eyebrow : null, level, stats: renderStatus === 'ready' ? stats : [] },
    weekLine: renderStatus === 'ready' && weekDays !== null ? rhythmSentence(weekDays) : null,
    placeOf: (missionId: string) => MISSIONS.find((m) => m.id === missionId)?.place,
    stages, canDo, thenNow, yourFrench, sounds, progress, week, tiles, rows, hasWeek, start, checking, heldBack, badges,
    actions: {
      go, startFirst, openLedger,
      retry: () => { setStatus('loading'); setAttempt((n) => n + 1); },
      openLock: (feature: string) => { if (owned()) locks.open(feature as LockedFeature); },
      openWeek: () => nav.navigate('WeekWrapped'),
      openProfile: () => nav.navigate('Profile'),
      openBadges: () => setBadges(true),
      closeBadges: () => setBadges(false),
    },
  };
}

export type JourneyLookData = ReturnType<typeof useJourneyLookData>;
