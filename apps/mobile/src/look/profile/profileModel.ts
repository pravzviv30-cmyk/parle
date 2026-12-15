/**
 * Profile in the new look (stage 6 S3, board You.dc.html "Profile" and
 * "Profile · below the fold"). A pushed page (N12): a plain back, a labelled
 * Settings button (N13), no tab bar. Every word comes from
 * `settings/profileView.ts`; this module only decides what is drawn where and
 * what each row opens. Imports no React and no React Native.
 */
import {
  EDIT_NAME_LINK, FRIENDS_ROW, FRIENDS_SUB, HELP_FEEDBACK_ROW, JOURNEY_ROW, JOURNEY_SUB, LEARNING_GROUP,
  LEARNING_PREFERENCES_ROW, MEMORY_PROFILE_SUB, MORE_GROUP, NAME_UNSET, PLAN_EYEBROW, PRIVACY_ROW, PRIVACY_SUB,
  SAVED_PHRASES_ROW, SOUNDS_ROW, YOUR_FRENCH_GROUP, YOUR_TUTOR_ROW, memoryRowTitle,
  type PlanCardView, type ProfileStat,
} from '../../settings/profileView.ts';
import type { CloudGround, CloudMood, CloudPose } from '../cloud/cloudModel.ts';

/** The words for the Settings button (N13): a label, not a gear. */
export const SETTINGS_BUTTON = 'Settings';
/** The two rows that leave Speak's tiles (bn:70), in TutorTab's words (`tutor/speakTabView.ts` speakTiles). */
export const PRONUNCIATION_ROW = 'Pronunciation help';
export const TUTOR_INTRO_ROW = 'How your tutor works';

/** What a row opens. The container maps each to the route the old screen (or Speak) opens. */
export type ProfileTarget =
  | 'editName' | 'tutorVoice' | 'help'
  | 'LearningPreferences' | 'TutorMemory' | 'SoundJourneyTile' | 'TutorIntro'
  | 'journey' | 'Phrasebook' | 'sounds' | 'Friends' | 'Policy'
  | 'plan' | 'stat:MyFrench' | 'stat:Streak';

export type ProfileRow = { key: string; title: string; detail?: string; locked: boolean; open: ProfileTarget; avatar?: string; /** The feature whose plan the lock pill names. */ lock?: 'tutorMemory' | 'sounds' };
export type ProfileGroup = { title: string; rows: ProfileRow[] };

export type ProfileInput = {
  name: string | null;
  since: string | null;
  initial: string;
  stats: readonly ProfileStat[];
  plan: PlanCardView;
  tutor: string;
  preferences: string;
  memoryLocked: boolean;
  soundsLocked: boolean;
  sounds: string | null;
  saved: string | null;
  /** Help and feedback is absent while no address is supplied (F922). */
  help: boolean;
};

export type ProfileState = {
  /** N12: a pushed page with a plain back and no tab bar. */
  header: { back: true; tabBar: false; settings: string };
  identity: { initial: string; name: string; since: string | null; edit: string };
  tiles: { key: ProfileStat['key']; title: string; detail: string; tone: 'surface' | 'sun'; open: ProfileTarget }[];
  /** Quiet (bn:65), with a quiet button; never the colour moment. */
  plan: { eyebrow: string; title: string | null; line: string; action: string; tone: 'quiet' };
  groups: ProfileGroup[];
  /** Calm, sitting on the page ground below the fold. */
  cloud: { mood: CloudMood; pose: CloudPose; ground: CloudGround };
  /** Profile has no filled button (build-notes rule 5). */
  primary: null;
};

export function profileState(input: ProfileInput): ProfileState {
  const learning: ProfileRow[] = [
    { key: 'preferences', title: LEARNING_PREFERENCES_ROW, detail: input.preferences, locked: false, open: 'LearningPreferences' },
    { key: 'tutor', title: YOUR_TUTOR_ROW, detail: input.tutor, locked: false, open: 'tutorVoice', avatar: input.tutor.slice(0, 1).toUpperCase() },
    { key: 'memory', title: memoryRowTitle(input.tutor), detail: MEMORY_PROFILE_SUB, locked: input.memoryLocked, open: 'TutorMemory', lock: 'tutorMemory' },
    { key: 'pronunciation', title: PRONUNCIATION_ROW, locked: input.soundsLocked, open: 'SoundJourneyTile', lock: 'sounds' },
    { key: 'intro', title: TUTOR_INTRO_ROW, locked: false, open: 'TutorIntro' },
  ];
  const french: ProfileRow[] = [
    { key: 'journey', title: JOURNEY_ROW, detail: JOURNEY_SUB, locked: false, open: 'journey' },
    { key: 'saved', title: SAVED_PHRASES_ROW, detail: input.saved ?? undefined, locked: false, open: 'Phrasebook' },
    { key: 'sounds', title: SOUNDS_ROW, detail: input.sounds ?? undefined, locked: input.soundsLocked, open: 'sounds', lock: 'sounds' },
  ];
  const more: ProfileRow[] = [
    { key: 'friends', title: FRIENDS_ROW, detail: FRIENDS_SUB, locked: false, open: 'Friends' },
    ...(input.help ? [{ key: 'help', title: HELP_FEEDBACK_ROW, locked: false, open: 'help' as const }] : []),
    { key: 'privacy', title: PRIVACY_ROW, detail: PRIVACY_SUB, locked: false, open: 'Policy' },
  ];
  return {
    header: { back: true, tabBar: false, settings: SETTINGS_BUTTON },
    identity: { initial: input.initial, name: input.name ?? NAME_UNSET, since: input.since, edit: EDIT_NAME_LINK },
    tiles: input.stats.map((s) => ({
      key: s.key, title: s.value ?? ' ', detail: s.label,
      // bn:119: the run is the one tile in sun.
      tone: s.key === 'streak' ? 'sun' as const : 'surface' as const,
      open: s.route === 'Streak' ? 'stat:Streak' as const : 'stat:MyFrench' as const,
    })),
    plan: { eyebrow: PLAN_EYEBROW, title: input.plan.title, line: input.plan.line, action: input.plan.action, tone: 'quiet' },
    groups: [
      { title: LEARNING_GROUP, rows: learning },
      { title: YOUR_FRENCH_GROUP, rows: french },
      { title: MORE_GROUP, rows: more },
    ],
    cloud: { mood: 'calm', pose: 'sit', ground: 'ground' },
    primary: null,
  };
}
