/**
 * The Practice tab's reads and doors for the new look (stage 6, S3), lifted
 * from PracticeTab.tsx with no behaviour change: the same library read and
 * account fence, the same lock seam (a locked tap opens the Wall through
 * tapThrough), the same tutor probe before a first conversation, the same
 * recorded-line player. look/ may not import auth, purchases or storage, so
 * they are read here.
 */
import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { useLive } from '../app/LiveContext.tsx';
import { useAuth } from '../auth/useAuth.tsx';
import { useFeatureAccess } from '../access/useFeatureAccess.ts';
import { tapThrough, type LockedFeature } from '../access/featureAccess.ts';
import { useProfile } from '../app/ProfileContext.tsx';
import { avatarInitial } from '../profile/avatar.ts';
import { tutorGate } from '../tutor/gate.ts';
import { DAILY_ITEMS } from '../daily/catalogue.ts';
import { TUTOR_DAILY_AUDIO } from '../daily/tutorAudioManifest.ts';
import { shadowingPhrase } from '../daily/shadowing.ts';
import { dailyTutorVoice } from '../daily/tutorAudio.ts';
import * as tutorVoice from '../speech/tutorVoice.ts';
import { useLibraryData } from '../practice/useLibraryData.ts';
import { useRecordedLine } from '../practice/recordedPlayer.ts';
import { soundLead } from '../practice/soundLead.ts';
import type { PracticeRoute } from '../practice/practiceTabView.ts';
import type { ExploreTopic } from '../main/exploreCatalogue.ts';
import { useContinueArc } from '../purchases/useContinueArc.ts';
import { scopeGeneration } from '../storage/scope.ts';

export function usePracticeLookData() {
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const { recheck } = useLive();
  const { user, adapter } = useAuth();
  const locks = useFeatureAccess(user?.id);
  const { profile } = useProfile();
  const voice = dailyTutorVoice(profile.tutorVoice);
  const recorded = useRecordedLine();
  const shadowPhrase = shadowingPhrase(DAILY_ITEMS, TUTOR_DAILY_AUDIO, voice);
  const revisitAllowed = useContinueArc() === true;
  const library = useLibraryData();
  const { data } = library;
  const [topic, setTopic] = useState<ExploreTopic | null>(null);
  const [query, setQuery] = useState('');
  const [checking, setChecking] = useState(false);
  const [heldBack, setHeldBack] = useState<{ textMode?: boolean } | null>(null);
  const accountScope = scopeGeneration();
  useEffect(() => { setTopic(null); setQuery(''); setChecking(false); setHeldBack(null); }, [accountScope]);
  const owns = () => library.ownsNow();

  useEffect(() => () => tutorVoice.stop(), []);
  useFocusEffect(useCallback(() => () => recorded.stop(), [recorded.stop]));

  const go = (route: PracticeRoute) => {
    if (!owns()) return;
    recorded.stop();
    nav.navigate(route.screen, 'params' in route ? route.params : undefined);
  };
  const through = (feature: LockedFeature, route: PracticeRoute) => tapThrough(locks.access, feature, locks.open, () => go(route));

  /** A live conversation, probed the way the hero's start is (F555). */
  const startFirst = () => {
    if (checking || !owns()) return;
    setChecking(true);
    void recheck().then((answered) => {
      if (!owns()) return;
      setChecking(false);
      const decision = tutorGate(answered);
      if (!decision.go) { setHeldBack(decision.heldBack); return; }
      setHeldBack(null);
      nav.navigate(decision.screen, decision.params);
    }).catch(() => {
      if (!owns()) return;
      setChecking(false);
      setHeldBack({ textMode: false });
    });
  };

  const now = Date.now();
  return {
    data, failed: library.failed, cached: library.cached, loading: library.loading, olderPage: library.olderPage,
    hasOlder: library.nextCursor !== null, access: locks.access, revisitAllowed, savedText: adapter.kind === 'supabase',
    patterns: profile.brain.errorPatterns, shadowId: shadowPhrase ? shadowPhrase.id : null,
    tune: data === null ? null : soundLead({ checks: data.checks, now, voice, recordings: TUTOR_DAILY_AUDIO, items: DAILY_ITEMS }),
    refused: heldBack !== null, topic, query, now, checking, playing: recorded.playing,
    initial: avatarInitial(profile.name),
    actions: {
      go, through, startFirst, setTopic, setQuery,
      retry: library.retry, older: library.older, newest: library.newest,
      shadow: (id: string) => { if (owns()) nav.navigate('DailyPractice', { id, mode: 'shadowing' }); },
      conversations: () => { if (owns()) nav.navigate('Conversations'); },
      hear: (asset: number) => { if (!owns()) return; tutorVoice.stop(); recorded.toggle(asset); },
      soundCheck: (missionId: string) => { if (owns()) nav.navigate('SoundCheck', { missionId }); },
      profile: () => nav.navigate('Profile'),
    },
  };
}
