/** Explore's new-look states for the preview seam (stage 6, S3): fixture state, no-op actions, no network or navigation. */
import type { ReactElement } from 'react';
import { ExploreBody, type ExploreActions, type ExploreBodyState } from '../look/explore/ExploreView.tsx';
import { EXPLORE_FILTERS } from '../main/exploreView.ts';

const none = () => {};
const actions: ExploreActions = { search: none, toggle: none, clear: none, idea: none, topic: none, allTopics: none, seeAll: none, browseWords: none, more: none, seed: none, profile: none };
const all = { prepare: true, topics: true, situations: true, next: true, practice: true, further: true, words: true };

const browse: ExploreBodyState = {
  view: 'browse', initial: 'M', query: '', filters: EXPLORE_FILTERS.map(f => ({ ...f, on: false })), showFilters: false, clear: null, shown: all,
  next: { line: 'Live with Émilie, picked for you', ideas: [{ key: 'a', title: 'Order something you like', fr: 'Au café' }, { key: 'b', title: 'Tell me about yourself', fr: 'Ce que tu aimes' }], disabled: false },
  topics: { link: 'All 10 topics', tiles: [
    { key: 'food', title: 'Food & cafés', detail: 'Order, ask, pay' }, { key: 'friends', title: 'Friends & plans', detail: 'Meet, invite, catch up' },
    { key: 'travel', title: 'On the move', detail: 'Trains, métro, directions' }, { key: 'work', title: 'Work & study', detail: 'Introduce yourself, meetings' }] },
  collections: [], situationsTitle: 'Situations for you', seeAll: true,
  situations: [
    { key: 's1', title: 'A seat on the terrace', detail: '7 min, with your tutor, starting out, free sample', onPress: none },
    { key: 's2', title: 'A kilo of apples', detail: '6 min, with your tutor, starting out', onPress: none },
    { key: 's3', title: 'Which platform', detail: '7 min, with your tutor, starting out', onPress: none }],
  moreSituations: false,
  words: [
    { key: 'w1', fr: 'un crème', en: 'a coffee with milk', hear: { label: 'Hear a coffee with milk', onPress: none }, onPress: none },
    { key: 'w2', fr: 'une carafe d’eau', en: 'a jug of tap water', hear: { label: 'Hear a jug of tap water', onPress: none }, onPress: none },
    { key: 'w3', fr: 'sur place ou à emporter', en: 'eating in or taking away', hear: null, onPress: none }],
  morePhrases: false,
  practice: [
    { key: 'sound', title: 'Sound practice', detail: 'One sound at a time', icon: 'sound', onPress: none },
    { key: 'hear', title: 'Hear & practise', detail: 'In your tutor’s voice', icon: 'hear', onPress: none },
    { key: 'keep', title: 'Keep a conversation going', detail: 'Join two thoughts', icon: 'keep', onPress: none },
    { key: 'start', title: 'Start speaking', detail: 'Guided basics', icon: 'start', onPress: none }],
  further: [
    { key: 'plans-change', title: 'When plans change', detail: 'Explain a delay, agree a new plan', pill: null, onPress: none },
    { key: 'tell-it-your-way', title: 'Tell it your way', detail: 'Tell a story, disagree politely', pill: 'Core', onPress: none },
    { key: 'prepare', title: 'Prepare for something real', detail: 'Tell Émilie what’s coming up', pill: 'Max', onPress: none }],
  seed: null, failed: false,
};

const narrowed = { query: 'ski lessons', showFilters: true, filters: EXPLORE_FILTERS.map(f => ({ ...f, on: f.key === 'starting' })), clear: 'Clear search and filters', seeAll: false };

const nothing: ExploreBodyState = { ...browse, ...narrowed, view: 'nothing', situations: [], words: [], seed: { title: 'Talk about this with your tutor', disabled: false } };
const results: ExploreBodyState = { ...browse, ...narrowed, query: 'café', view: 'results', situationsTitle: 'Search results',
  collections: [{ key: 'topic:food', title: 'Food & cafés', detail: '12 conversation starters', onPress: none }], moreSituations: true, morePhrases: true,
  seed: { title: 'Talk about this topic', disabled: false } };

const draw = (state: ExploreBodyState) => () => <ExploreBody state={state} actions={actions} />;

export const EXPLORE_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-explore-browse': { label: 'Explore, first screen to the end of the page', render: draw(browse) },
  'look-explore-nothing': { label: 'Explore, nothing found', render: draw(nothing) },
  'look-explore-results': { label: 'Explore, search results (not drawn)', render: draw(results) },
  'look-explore-tutor-failed': { label: 'Explore, tutor could not connect (not drawn)', render: draw({ ...results, failed: true }) },
};
