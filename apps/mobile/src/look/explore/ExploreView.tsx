/**
 * Explore in Citron and Corail (stage 6, S3; board Tabs, Explore cells;
 * per-screen.md "Tabs"; bn:64,108-110,160-161). The container makes the old
 * tab's reads (tabs/ExploreTab.tsx) and builds the state; ExploreBody draws
 * it. The state, Cloud and the board's changes are exploreModel.ts's; what a
 * filter keeps and what a row says stay main/exploreView.ts's.
 */
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MISSIONS } from '@luvani/core';
import { seedOf } from '../../tutor/convoStart.ts';
import { useProfile } from '../../app/ProfileContext.tsx';
import { practicePreferencesOf } from '../../profile/practicePreferences.ts';
import { learningSuggestions } from '../../main/learningSuggestions.ts';
import { useConversationStart } from '../../main/useConversationStart.ts';
import { EXPLORE_TOPICS, exploreMissions, explorePhrases, exploreScenarios, exploreTopicSeed, isExploreTopic, topicOf, type ExploreTopic } from '../../main/exploreCatalogue.ts';
import { collectionCount, collectionCountLine, exploreCollection, PRACTICAL_COLLECTIONS, searchCollections, SKILL_COLLECTIONS } from '../../main/exploreCollections.ts';
import { collectionAccessNote, EXPLORE_FILTERS, phraseFacts, phraseMatches, sectionShown, seedRowTitle, situationMeta, situationRoute, situationsFor, toggleFilter, type ExploreFilter, type ExploreSection } from '../../main/exploreView.ts';
import { FURTHER_TILES, PRACTICE_CARDS, TOPIC_TILES } from '../../main/exploreArt.ts';
import { useFeatureAccess } from '../../access/useFeatureAccess.ts';
import { useExploreLookData } from '../../tabs/useExploreLookData.ts';
import { dailyTutorVoice, tutorAudioFor } from '../../daily/tutorAudio.ts';
import { TUTOR_DAILY_AUDIO } from '../../daily/tutorAudioManifest.ts';
import { tutorNameOf } from '../../tutor/tutorName.ts';
import { useHear } from '../../scenes/useHear.ts';
import { useLook } from '../../main/bTheme.tsx';
import { avatarInitial } from '../../profile/avatar.ts';
import { lookRadii } from '../tokens.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { MicMark, PracticeMark, SavedMark, SpeakMark } from '../marks/Marks.tsx';
import { IconButton, LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { Card } from '../parts/Card.tsx';
import { Chip } from '../parts/Chip.tsx';
import { Field } from '../parts/Field.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Tile } from '../parts/Tile.tsx';
import { lookText } from '../parts/text.ts';
import {
  clearLabel, COLLECTIONS_TITLE, EXPLORE_TITLE, exploreCloud, exploreState, filtersShown, FURTHER_SHOWN, FURTHER_TITLE, furtherPill, lockSpokenFor, MORE_PHRASES, MORE_SITUATIONS,
  NEXT_TITLE, nextLine, NO_PHRASE, NO_SITUATION, PRACTICE_TITLE, practiceIcon, prepareRow, RESULTS_TITLE, SEARCH_LABEL, SEARCH_PLACEHOLDER, SEED_LINE,
  SITUATIONS_TITLE, TOPIC_TONES, TOPICS_TITLE, TUTOR_FAILED, WORDS_TITLE, type ExploreState, type PracticeIcon,
} from './exploreModel.ts';

type Row = { key: string; title: string; detail?: string; pill?: string | null; onPress: () => void };
type Word = { key: string; fr: string; en: string; hear: { label: string; onPress: () => void } | null; onPress: () => void };

export type ExploreBodyState = {
  view: ExploreState;
  query: string;
  filters: readonly { key: ExploreFilter; label: string; on: boolean }[];
  showFilters: boolean;
  clear: string | null;
  shown: Readonly<Record<ExploreSection, boolean>>;
  next: { line: string; ideas: readonly { key: string; title: string; fr: string }[]; disabled: boolean };
  topics: { link: string; tiles: readonly { key: string; title: string; detail: string }[] };
  collections: readonly Row[];
  situationsTitle: string;
  seeAll: boolean;
  situations: readonly Row[];
  moreSituations: boolean;
  words: readonly Word[];
  morePhrases: boolean;
  practice: readonly { key: string; title: string; detail: string; icon: PracticeIcon; onPress: () => void }[];
  further: readonly Row[];
  seed: { title: string; disabled: boolean } | null;
  failed: boolean;
  /** The avatar's initial for the header's Profile button, or null for the plain mark. */ initial: string | null;
};

export type ExploreActions = {
  search: (text: string) => void; toggle: (key: ExploreFilter) => void; clear: () => void;
  idea: (key: string) => void; topic: (key: string) => void; allTopics: () => void; seeAll: () => void;
  browseWords: () => void; more: () => void; seed: () => void; profile: () => void;
};

export function ExploreView() {
  const nav = useNavigation<{ navigate: (screen: string, params?: object) => void }>();
  const { profile } = useProfile(); const suggestions = learningSuggestions(practicePreferencesOf(profile)); const conversation = useConversationStart();
  const { accessLabel } = useExploreLookData();
  const locks = useFeatureAccess(); const voice = dailyTutorVoice(profile.tutorVoice); const tutorName = tutorNameOf(profile);
  const route = useRoute(); const routeTopic = (route.params as { topic?: unknown } | undefined)?.topic;
  const [topic, setTopic] = useState<ExploreTopic | null>(isExploreTopic(routeTopic) ? routeTopic : null); const [query, setQuery] = useState(''); const [limit, setLimit] = useState(12);
  const [filters, setFilters] = useState<ReadonlySet<ExploreFilter>>(new Set());
  const sound = useHear();
  useEffect(() => { if (isExploreTopic(routeTopic)) setTopic(routeTopic); }, [routeTopic]);
  useEffect(() => setLimit(12), [topic, query, filters]);
  const env = useMemo(() => ({ audio: TUTOR_DAILY_AUDIO, voice }), [voice]);
  const missions = useMemo(() => exploreMissions(query, topic), [query, topic]);
  const phrases = useMemo(() => explorePhrases(query, topic, suggestions.preferredTier), [query, topic, suggestions.preferredTier]);
  const scenarios = useMemo(() => exploreScenarios(query, topic, suggestions.preferredTier), [query, topic, suggestions.preferredTier]);
  const collections = useMemo(() => topic ? [] : searchCollections(query), [topic, query]);
  const searching = query.trim().length > 0 || topic !== null; const topicSeed = exploreTopicSeed(query, topic);
  const narrowing = searching || filters.size > 0;
  const situations = useMemo(() => situationsFor(scenarios, searching ? missions : MISSIONS, filters, env, narrowing ? limit + 1 : 3), [scenarios, missions, searching, filters, env, narrowing, limit]);
  const words = useMemo(() => phrases.filter(item => phraseMatches(phraseFacts(item, env), filters)), [phrases, filters, env]);
  const shownWords = words.slice(0, narrowing ? limit : 3);
  const options = { tier: suggestions.preferredTier, audio: TUTOR_DAILY_AUDIO, voice };
  const nothingFound = situations.length === 0 && words.length === 0 && collections.length === 0;
  const openCollection = (id: string) => nav.navigate('ExploreCollection', { id });
  const view = exploreState({ searching, narrowing, nothingFound });
  const shownOf = (section: ExploreSection) => !searching && sectionShown(section, filters);
  const prepare = prepareRow(tutorName, locks.access('realMoment') === 'locked');

  const state: ExploreBodyState = {
    view, query, initial: avatarInitial(profile.name),
    filters: EXPLORE_FILTERS.map(f => ({ ...f, on: filters.has(f.key) })),
    showFilters: filtersShown({ searching, narrowing }),
    clear: narrowing ? clearLabel(searching) : null,
    shown: { prepare: shownOf('prepare'), topics: shownOf('topics'), situations: sectionShown('situations', filters), next: shownOf('next'), practice: shownOf('practice'), further: shownOf('further'), words: sectionShown('words', filters) },
    next: { line: nextLine(tutorName), ideas: suggestions.ideas.map(idea => ({ key: idea.fr, title: idea.title, fr: idea.fr })), disabled: conversation.checking },
    topics: { link: `All ${EXPLORE_TOPICS.length} topics`, tiles: EXPLORE_TOPICS.slice(0, 4).map(t => ({ key: t.key, title: t.title, detail: TOPIC_TILES[t.key]?.line ?? '' })) },
    collections: searching ? collections.map(col => ({ key: col.id, title: col.title, detail: collectionCountLine(col, collectionCount(col, options)), onPress: () => openCollection(col.id) })) : [],
    situationsTitle: topic ? topicOf(topic).title : searching ? RESULTS_TITLE : SITUATIONS_TITLE,
    seeAll: !narrowing,
    situations: situations.slice(0, narrowing ? limit : 3).map(facts => {
      const target = situationRoute(facts);
      return { key: facts.id, title: facts.title, detail: situationMeta(facts, facts.kind === 'scenario' ? accessLabel({ kind: 'scenario', id: facts.id }) : null), onPress: () => nav.navigate(target.screen, target.params) };
    }),
    moreSituations: narrowing && situations.length > limit,
    words: shownWords.map(item => {
      const asset = tutorAudioFor(TUTOR_DAILY_AUDIO, item.id, voice);
      return { key: item.id, fr: item.fr, en: item.en, hear: asset !== undefined || sound.deviceFrench ? { label: `Hear ${item.en}`, onPress: () => void sound.hear(item.fr, asset) } : null, onPress: () => nav.navigate('DailyPractice', { id: item.id }) };
    }),
    morePhrases: narrowing && words.length > limit,
    practice: [
      { key: 'sound', title: 'Sound practice', detail: PRACTICE_CARDS.sound!.line, icon: practiceIcon('sound'), onPress: () => nav.navigate('SoundDrill') },
      ...SKILL_COLLECTIONS.map(col => ({ key: col.id, title: col.id === 'guided-situations' && !suggestions.fresh ? 'Guided basics, if you want a refresher' : col.title, detail: (PRACTICE_CARDS[col.id] ?? PRACTICE_CARDS.sound!).line, icon: practiceIcon(col.id), onPress: () => openCollection(col.id) })),
    ],
    further: [
      ...PRACTICAL_COLLECTIONS.filter(col => (FURTHER_SHOWN as readonly string[]).includes(col.id))
        .sort((x, y) => suggestions.fluent ? Number(y.id === 'tell-it-your-way') - Number(x.id === 'tell-it-your-way') : 0)
        .map(col => ({ key: col.id, title: col.title, detail: FURTHER_TILES[col.id]?.line ?? col.outcome, pill: furtherPill(collectionAccessNote((col.refs ?? []).map(ref => accessLabel(ref)))), onPress: () => openCollection(col.id) })),
      // Prepare is one row now (bn:110); its own page asks what is coming up. App.tsx's RealMoment route keeps the lock.
      ...(shownOf('prepare') ? [{ key: 'prepare', title: prepare.title, detail: prepare.detail, pill: prepare.pill, onPress: () => nav.navigate('RealMoment', {}) }] : []),
    ],
    seed: searching ? { title: seedRowTitle(topicSeed !== null, nothingFound), disabled: conversation.checking } : null,
    failed: conversation.failed,
  };

  const actions: ExploreActions = {
    search: setQuery,
    toggle: key => setFilters(now => toggleFilter(now, key)),
    clear: () => { setQuery(''); setTopic(null); setFilters(new Set()); nav.navigate('Explore', { topic: undefined }); },
    idea: key => { const idea = suggestions.ideas.find(i => i.fr === key); if (idea) conversation.start({ seedTopic: seedOf(idea) }); },
    topic: key => openCollection(exploreCollection(`topic:${key}`)!.id),
    allTopics: () => openCollection('everyday'),
    seeAll: () => openCollection('everyday'),
    browseWords: () => nav.navigate('DailyLibrary'),
    more: () => setLimit(n => n + 12),
    seed: () => { if (conversation.checking) return; if (topicSeed) conversation.start({ seedTopic: topicSeed }); else nav.navigate('Tutor'); },
    profile: () => nav.navigate('Profile'),
  };
  return <ExploreBody state={state} actions={actions} />;
}

const ICONS: Record<PracticeIcon, typeof SpeakMark> = { sound: SpeakMark, hear: SavedMark, keep: PracticeMark, start: MicMark };

export function ExploreBody({ state: s, actions: a }: { state: ExploreBodyState; actions: ExploreActions }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const cloud = exploreCloud(s.view);
  const heading = (words: string, link?: { label: string; onPress: () => void }) => <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
    <Text accessibilityRole="header" style={[t.bold(18), { color: c.ink }]}>{words}</Text>
    {link ? <View><LinkButton label={link.label} onPress={link.onPress} /></View> : null}
  </View>;
  const rows = (list: readonly Row[]) => <Card list>{list.map((r, i) => <ListRow key={r.key} first={i === 0} title={r.title} detail={r.detail}
    lock={r.pill ? { label: r.pill, said: lockSpokenFor(r.pill) } : undefined} onPress={r.onPress} />)}</Card>;
  const browse = s.view === 'browse';

  return <Page header={<ScreenHeader title={EXPLORE_TITLE} trailing={<IconButton label="Profile" onPress={a.profile}
    icon={s.initial ? <Text aria-hidden style={[t.bold(16), { color: c.ink }]}>{s.initial}</Text> : <View aria-hidden style={{ width: 6, height: 6, borderRadius: lookRadii.pill, backgroundColor: c.ink }} />} />} />}>
    <Field label={SEARCH_LABEL} value={s.query} onChangeText={a.search} placeholder={SEARCH_PLACEHOLDER} />
    {s.showFilters ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {s.filters.map(f => <Chip key={f.key} label={f.label} on={f.on} onPress={() => a.toggle(f.key)} />)}
    </View> : null}

    {s.view === 'nothing' && cloud ? <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
      <CloudSlot mood={cloud.mood} pose={cloud.pose} size={140} ground="ground" />
      <Text style={[t.body(16), { color: c.ink, textAlign: 'center' }]}>{NO_SITUATION}</Text>
    </View> : null}

    {browse && s.shown.next ? <View style={{ gap: 8 }}>
      {cloud ? <View style={{ alignItems: 'flex-end', marginBottom: -14, paddingRight: 16 }}><CloudSlot mood={cloud.mood} pose={cloud.pose} host="perch" size={64} ground="sun" /></View> : null}
      <Card sun>
        <Text style={[t.caps(), { color: c.inkOnAccent }]}>{NEXT_TITLE}</Text>
        <Text style={[t.bold(16), { color: c.inkOnAccent }]}>{s.next.line}</Text>
      </Card>
      <Card list>{s.next.ideas.map((idea, i) => <ListRow key={idea.key} first={i === 0} title={idea.title} detail={idea.fr} onPress={s.next.disabled ? undefined : () => a.idea(idea.key)} />)}</Card>
    </View> : null}

    {browse && s.shown.topics ? <View style={{ gap: 8 }}>
      {heading(TOPICS_TITLE, { label: s.topics.link, onPress: a.allTopics })}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {s.topics.tiles.map((tile, i) => <View key={tile.key} style={{ flexBasis: '47%', flexGrow: 1 }}>
          <Tile title={tile.title} detail={tile.detail} tone={TOPIC_TONES[i] ?? 'surface'} onPress={() => a.topic(tile.key)} />
        </View>)}
      </View>
    </View> : null}

    {s.collections.length > 0 ? <View style={{ gap: 8 }}>{heading(COLLECTIONS_TITLE)}{rows(s.collections)}</View> : null}

    {s.view !== 'nothing' && s.shown.situations ? <View style={{ gap: 8 }}>
      {heading(s.situationsTitle, s.seeAll ? { label: 'See all', onPress: a.seeAll } : undefined)}
      {s.situations.length > 0 ? rows(s.situations) : <Text style={[t.body(15), { color: c.muted }]}>{NO_SITUATION}</Text>}
      {s.moreSituations ? <QuietButton label={MORE_SITUATIONS} onPress={a.more} /> : null}
    </View> : null}

    {s.view !== 'nothing' && s.shown.words ? <View style={{ gap: 8 }}>
      {heading(WORDS_TITLE, { label: 'Browse all', onPress: a.browseWords })}
      {s.words.length > 0 ? <View style={{ gap: 8 }}>{s.words.map(w => <View key={w.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}><Tile tone="sun" lang="fr" title={w.fr} detail={w.en} onPress={w.onPress} /></View>
        {w.hear ? <IconButton label={w.hear.label} onPress={w.hear.onPress} icon={<SpeakMark size={20} />} /> : null}
      </View>)}</View> : <Text style={[t.body(15), { color: c.muted }]}>{NO_PHRASE}</Text>}
      {s.morePhrases ? <QuietButton label={MORE_PHRASES} onPress={a.more} /> : null}
    </View> : null}

    {browse && s.shown.practice ? <View style={{ gap: 8 }}>
      {heading(PRACTICE_TITLE)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {s.practice.map(p => { const Icon = ICONS[p.icon]; return <View key={p.key} style={{ flexBasis: '47%', flexGrow: 1 }}>
          <Tile column title={p.title} detail={p.detail} icon={<Icon size={28} />} onPress={p.onPress} />
        </View>; })}
      </View>
    </View> : null}

    {browse && s.shown.further ? <View style={{ gap: 8 }}>{heading(FURTHER_TITLE)}{rows(s.further)}</View> : null}

    {s.seed ? <Card list><ListRow first title={s.seed.title} detail={SEED_LINE} onPress={a.seed} /></Card> : null}
    {s.failed ? <View accessibilityLiveRegion="polite"><Note bad>{TUTOR_FAILED}</Note></View> : null}
    {s.clear ? <LinkButton label={s.clear} onPress={a.clear} /> : null}
  </Page>;
}
