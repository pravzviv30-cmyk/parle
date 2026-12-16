/** Speak's new-look states for the preview seam (stage 6, S3): fixture state, no-op actions, no network or navigation. */
import { sceneBrief } from '../look/speak/speakModel.ts';
import { libraryRows } from '../look/explore/exploreModel.ts';
import type { ReactElement } from 'react';
import { SpeakBody, type SpeakActions, type SpeakBodyState } from '../look/speak/SpeakView.tsx';

const none = () => {};
const actions: SpeakActions = { chooseMode: none, start: none, checkAgain: none, reloadHistory: none, replay: none, talk: none, walk: none, tryCafe: none, hear: none, navigate: none };
const row = (missionId: string, french: string, line: string, state: 'earned' | 'here' | 'ahead') => ({ missionId, french, line, state, next: state === 'here', route: { screen: 'ScenePreview', params: { missionId } } });

const ready: SpeakBodyState = {
  initial: 'M',
  view: 'ready', tutorName: 'Émilie', subtitle: 'Choose what to talk about with Émilie', checking: false, note: null,
  rec: { eyebrow: 'Recommended', title: 'Your first coffee', sentence: 'Order a coffee, say you will have it here, and pay.', minutes: 'About 3 minutes', prepare: { screen: 'ScenePreview', params: { missionId: 'm1' } } },
  answer: 'speak', correctionsChip: 'Corrections: Balanced', paceChip: 'Émilie’s pace: Normal',
  scenes: { heading: 'Starter scenes', rows: [row('m1', 'Le premier café', 'You can order a coffee', 'earned'), row('m2', 'Au café du coin', 'Order food and drink, then pay', 'here'), row('m3', 'À la réception', 'Check in and ask one question', 'ahead')] },
  replay: { french: 'Le premier café', line: 'A bit less help this time', locked: true },
  talk: [{ label: 'Order something you like', params: {} }, { label: 'Tell me about yourself', params: {} }, { label: 'Your own topic', params: {} }],
  tutor: { name: 'Émilie', caption: null, playing: false },
  minutes: '8 free minutes left, refills on Thursday at 4:10 pm', outOfTime: null,
  cafe: { fr: 'Un café, s’il vous plaît.', en: 'A coffee, please.' }, walk: false,
  brief: sceneBrief('mission:cafe'), library: libraryRows('Émilie', true),
};

const draw = (state: SpeakBodyState) => () => <SpeakBody state={state} actions={actions} />;

export const SPEAK_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-speak-first-screen': { label: 'Speak, first screen and below the fold (Free)', render: draw(ready) },
  'look-speak-less-help': { label: 'Speak, less help open on a plan', render: draw({ ...ready, replay: { ...ready.replay!, locked: false } }) },
  'look-speak-offline': { label: 'Speak, tutor cannot connect', render: draw({ ...ready, view: 'offline' }) },
  'look-speak-checking': { label: 'Speak, checking (not drawn)', render: draw({ ...ready, checking: true }) },
  'look-speak-loading': { label: 'Speak, history loading (not drawn)', render: draw({ ...ready, view: 'loading' }) },
  'look-speak-unread': { label: 'Speak, history unread (not drawn)', render: draw({ ...ready, view: 'unread' }) },
  'look-speak-out-of-time': { label: 'Speak, free time used (not drawn)', render: draw({ ...ready, view: 'outOfTime', note: 'Practice and review still work offline.', minutes: 'Your next free conversation is ready on Thursday at 4:10 pm. Until then, practise offline.',
    outOfTime: { title: 'You’ve used your free conversation', body: 'Your next free conversation is ready on Thursday at 4:10 pm. Your phrases are all still here.', action: 'See the plans' } }) },
};
