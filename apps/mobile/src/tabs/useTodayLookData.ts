/**
 * Today's reads for the new look (stage 6 S3), outside look/ because they
 * touch storage, billing and the account (look/importBan.test.ts). It makes
 * the same calls the old tab makes, with no change of behaviour: HomeTab's
 * storage read and its fix, NextTaskCard's billing read and lead rule
 * (`todayLead`, `sceneOrExplore`), the scene's gated start (`useSceneStart`),
 * the offline recheck and the game layer. It hands `look/today/todayModel.ts`
 * plain facts and runs each of the model's actions on the route the old tab used.
 */
import { useCallback, useState } from 'react';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { levelFor, localDayKey, missionStates, refillWhen, totalXp, type ConversationPack, type DrillExercise, type ReviewCard } from '@luvani/core';
import { practiceRouteParams } from '../practice/practiceRoute.ts';
import { recommendation } from '../practice/recommendation.ts';

import { useProfile } from '../app/ProfileContext.tsx';
import { useLive } from '../app/LiveContext.tsx';
import { useAuth } from '../auth/useAuth.tsx';
import { fetchBillingStatus } from '../purchases/client.ts';
import type { HomeBilling } from '../home/nextAction.ts';
import { heldWords, offersPlans, sceneOrExplore, starterTutorOpen, todayLead } from '../practice/nextTask.ts';
import { localPracticeFor, offlineNotice, deviceOnLine, offlineOffer } from '../practice/localPractice.ts';
import { recoverPracticeCompletion } from '../practice/completion.ts';
import { DAILY_ITEMS, todayItems } from '../daily/catalogue.ts';
import { TUTOR_DAILY_AUDIO } from '../daily/tutorAudioManifest.ts';
import { TUTOR_OFFLINE } from '../tutor/gate.ts';
import { tutorNameOf } from '../tutor/tutorName.ts';
import { firstNameOf } from '../tutor/dashboard.ts';
import { homeGreeting } from '../home/greeting.ts';
import { useHomeRefresh } from '../home/useHomeRefresh.ts';
import { useSkyClock } from '../home/useSkyClock.ts';
import { useSceneStart } from '../home/useSceneStart.ts';
import { fallbackHero, homeMissionFrom, type HomeMission } from '../home/homeMission.ts';
import { TODAY_COPY, TODAY_ROUTES, oneFix, reviewRow, sceneHeroLine, sceneTime } from '../home/todayView.ts';
import { dealForTier } from '../review/freeTier.ts';
import { loadDeck } from '../review/store.ts';
import { loadDrillBank } from '../drill/store.ts';
import { loadConversationPacks } from '../conversationPacks/store.ts';
import { loadPackMarks } from '../conversationPacks/marks.ts';
import { loadMissionCompletions } from '../missions/store.ts';
import { loadScenarioProgress } from '../missions/progressStore.ts';
import { missionCompletionsFrom } from '../missions/chooserView.ts';
import { loadActivity } from '../progress/activity.ts';
import { loadSoundChecks } from '../soundcheck/store.ts';
import { loadSavedStarter } from '../onboarding/savedStarter.ts';
import type { GuestPractice } from '../onboarding/guestModel.ts';
import { goalOf } from '../onboarding/goalLine.ts';
import { startAtOf } from '../profile/practicePreferences.ts';
import { madeFromConversations, type Replay } from '../practice/madeFrom.ts';
import { scopeGeneration } from '../storage/scope.ts';
import { useGame, useGoal, useStreak } from '../game/GameProvider.tsx';
import { dayLoopFacts, leadWithFix, type TodayAction, type TodayInput } from '../look/today/todayModel.ts';
import type { ActivityEntry } from '../progress/activity.ts';

type Read = { scope: number; now: number; activity: readonly ActivityEntry[]; deck: readonly ReviewCard[]; bank: readonly DrillExercise[]; packs: readonly ConversationPack[]; replay: Replay | null; hero: HomeMission | null; levelIndex: number; starter: GuestPractice | null };

/** Monday-first index of a local day. */
const mondayIndex = (at: number) => (new Date(at).getDay() + 6) % 7;

export function useTodayLookData(): {
  input: TodayInput; greeting: string; initial: string; starter: GuestPractice | null; run: (action: TodayAction) => void;
  /** HomeTab's first-run arrival (F1392): ready once the read has landed. */ arrival: { tutorName: string; ready: boolean };
  /** NextTaskCard's starter doors, by its rules (F1392). */ starterDoors: { tutor: (() => void) | undefined; plans: (() => void) | undefined };
} {
  const focused = useIsFocused();
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const { profile } = useProfile();
  const { user } = useAuth();
  const { live, recheck } = useLive();
  const tutorName = tutorNameOf(profile);
  const revision = useHomeRefresh(focused);
  const clock = useSkyClock(focused);
  const greeting = homeGreeting(firstNameOf(profile.name), clock);
  const { view, refresh } = useGame();
  const run = useStreak();
  const goal = useGoal();
  const startAt = startAtOf(profile);
  // NextTaskCard's placed-learner rule (F917), so the lead names the same scene.
  const startingMissionId = startAt === null && profile.brain.cefr.estimate === 'A1' && profile.brain.cefr.confidence === 'low' && profile.brain.cefr.evidence.length === 0 ? 'mission:cafe' : undefined;

  const [read, setRead] = useState<Read | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [billingRead, setBillingRead] = useState<{ scope: number; live: boolean; billing: HomeBilling | null; answered: boolean } | null>(null);
  const [checking, setChecking] = useState(false);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  // NextTaskCard's billing read (F961), unchanged.
  useFocusEffect(useCallback(() => {
    let cancelled = false; const scope = scopeGeneration();
    const reads = live && user !== null;
    setBillingRead((held) => held !== null && held.scope === scope && held.live === reads ? held : { scope, live: reads, billing: null, answered: !reads });
    if (reads) void fetchBillingStatus(user.id).then((result) => { if (!cancelled && scope === scopeGeneration()) setBillingRead((held) => ({ scope, live: reads, billing: result ?? (held !== null ? held.billing : null), answered: true })); });
    return () => { cancelled = true; };
  }, [live, user]));
  // HomeTab's and NextTaskCard's storage reads, in one pass; a refresh keeps what is drawn (F768).
  useFocusEffect(useCallback(() => {
    let cancelled = false; const scope = scopeGeneration();
    setRead((held) => (held !== null && held.scope === scope ? held : null)); setFailed(false);
    void recoverPracticeCompletion().catch(() => null).then(() => Promise.all([loadActivity({ strict: true }), loadDeck(), loadMissionCompletions(), loadScenarioProgress(), loadConversationPacks(), loadSoundChecks({ strict: true }), loadSavedStarter(), loadDrillBank(), loadPackMarks()]))
      .then(([activity, deck, completions, records, packs, checks, starter, bank, marks]) => {
        if (cancelled || scopeGeneration() !== scope) return;
        const now = Date.now();
        const levelIndex = levelFor(totalXp(activity)).index;
        const progress = missionStates(missionCompletionsFrom(completions), deck, now);
        const hero = homeMissionFrom({ progress, records, levelIndex, startingMissionId, goal: goalOf(profile), startAt, now });
        const replay = madeFromConversations({ packs, marks, deck, checks, bank, now })?.replay ?? null;
        setRead({ scope, now, activity, deck, bank, packs, replay, hero, levelIndex, starter });
      })
      .catch(() => { if (!cancelled && scopeGeneration() === scope) setFailed(true); });
    return () => { cancelled = true; };
  }, [profile, revision, attempt, startingMissionId, startAt]));

  const owned = read !== null && read.scope === scopeGeneration() ? read : null;
  const scene = useSceneStart(owned?.hero ?? fallbackHero());
  const billing = billingRead?.billing ?? null;
  const starter = owned !== null && owned.starter !== null && profile.brain.stats.sessions === 0 ? owned.starter : null;
  const fix = owned === null ? null : oneFix({ replay: owned.replay, deck: owned.deck, bank: owned.bank, packs: owned.packs, now: owned.now, tutorName });
  const baseLead = owned === null ? 'loading' as const : sceneOrExplore(todayLead({ live, billing, starter: starter !== null, answered: billingRead?.answered ?? false }), owned.hero !== null);
  const lead = leadWithFix(baseLead, fix !== null);
  const now = owned?.now ?? Date.now();
  const daily = todayItems(owned?.levelIndex ?? 0, now).phrase;
  const local = localPracticeFor(profile.tutorVoice, DAILY_ITEMS, TUTOR_DAILY_AUDIO);
  const cafe = owned !== null && local !== null && offlineOffer(owned.levelIndex) === 'cafe';
  const review = owned === null ? null : reviewRow(owned.deck, owned.now);
  const due = owned === null ? [] : dealForTier(owned.deck, owned.now).due;
  const hero = owned?.hero ?? null;
  const periodEnd = billing?.periodEnd ? new Date(billing.periodEnd) : null;
  const freeWhen = periodEnd !== null && Number.isFinite(periodEnd.getTime()) && periodEnd.getTime() > Date.now() ? refillWhen(periodEnd).replace(/^on /, '') : null;
  const held = billing !== null && (lead === 'outOfTime' || lead === 'lapsed') ? heldWords(billing, Date.now()) : null;
  const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
  const monday = dayStart.getTime() - mondayIndex(now) * 86_400_000;
  const practised = new Set(view?.days.practiceDays ?? []);
  const week = Array.from({ length: 7 }, (_, n) => practised.has(localDayKey(monday + n * 86_400_000 + 12 * 3_600_000)));
  // The day's loop (S3b): the warm-up opens the scene preview, so only a spine scene, which has lines, offers it.
  const warmup = hero !== null && hero.kind === 'scene' && hero.lines.length > 0 ? hero.mission.id : null;
  const facts = owned === null ? { spoke: false, lockedIn: false } : dayLoopFacts(owned.activity, dayStart.getTime());
  // Lock it in opens the recommended sitting, which picks as this does (practiceOpening), so offer it only when it has targets.
  const ready = owned !== null && recommendation({ resumable: null, deck: owned.deck, bank: owned.bank, packs: owned.packs, now: owned.now }).kind === 'start';

  const input: TodayInput = {
    read: failed ? 'failed' : owned === null ? 'loading' : 'ready',
    lead,
    scene: hero === null ? null : { label: hero.label, title: hero.french ?? hero.title, titleLang: hero.french !== null ? 'fr' : undefined, line: hero.label !== null ? sceneTime(hero) : sceneHeroLine(hero) },
    start: { label: scene.label, alt: scene.modes.other.label, held: scene.heldBack !== null ? TUTOR_OFFLINE.body : null },
    fix: fix === null ? null : { title: fix.english, line: `${TODAY_COPY.fixAsk} ${fix.after}`, action: TODAY_COPY.fixAction },
    offline: { notice: offlineNotice(deviceOnLine()), checking },
    free: { when: freeWhen, message: billing === null ? '' : heldWords({ ...billing, plan: 'trial' }, Date.now()).message },
    held,
    streak: run === null ? null : { lifetimeDays: run.lifetimeDays, current: run.current, practisedToday: run.today === 'practised' },
    goal: goal === null ? null : { minutes: goal.minutes, target: goal.target, met: goal.met },
    week, todayIndex: mondayIndex(now),
    savedToday: owned === null ? null : owned.deck.filter((c) => c.addedAt >= dayStart.getTime()).length,
    review: review === null ? null : { title: review.title, phrases: due.map((c) => c.front) },
    phrase: { fr: daily.fr },
    cafe,
    loop: { warmup: warmup !== null, ...facts, ready },
  };

  const act = (action: TodayAction) => {
    if (owned === null && action !== 'retry' && action !== 'phrase' && action !== 'recheck' && action !== 'profile') return;
    if (action === 'profile') nav.navigate(TODAY_ROUTES.profile);
    if (action === 'start') scene.open(scene.heldBack?.textMode ?? scene.modes.textMode);
    else if (action === 'startAlt') scene.open(scene.modes.other.textMode);
    else if (action === 'retry') { setRead(null); setAttempt((n) => n + 1); }
    else if (action === 'phrase') nav.navigate('DailyPractice', { id: daily.id });
    else if (action === 'cafe' && local !== null) nav.navigate('DailyPractice', { id: local.id, mode: 'shadowing' });
    else if (action === 'review') nav.navigate('Review');
    else if (action === 'plans') nav.navigate('Wall', { entry: 'refused' });
    else if (action === 'explore') nav.navigate('Explore');
    else if (action === 'fix' && fix !== null) nav.navigate(fix.route.screen, fix.route.params);
    else if (action === 'streak') nav.navigate('Streak');
    else if (action === 'warmup' && warmup !== null) nav.navigate('ScenePreview', { missionId: warmup });
    else if (action === 'lockIn') nav.navigate('Drill', practiceRouteParams({ origin: 'recommended', packId: null, exposed: false }));
    else if (action === 'recheck' && !checking) { setChecking(true); void recheck().catch(() => false).finally(() => setChecking(false)); }
  };
  const starterDoors = {
    tutor: starterTutorOpen({ live, billing, answered: billingRead?.answered ?? false }) ? () => nav.navigate('Tutor') : undefined,
    plans: offersPlans(billing) ? () => nav.navigate('Wall', { entry: 'recap' }) : undefined,
  };
  return { input, greeting: greeting.title, initial: (greeting.name ?? '').charAt(0).toUpperCase(), starter, run: act,
    arrival: { tutorName, ready: owned !== null && !failed }, starterDoors };
}
