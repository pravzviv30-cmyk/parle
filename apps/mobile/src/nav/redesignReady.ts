/**
 * Which routes and surfaces draw the redesign, Mélange (stage 6, S1; DECISIONS.md
 * UI-027, UI-028). Ported by hand from the paused redesign branch's ready list, without
 * its look clock.
 *
 * A name draws the new look only when the build flag is on AND it is listed
 * here. The flag, EXPO_PUBLIC_LUVANI_REDESIGN, is pinned "0" in every
 * non-development EAS profile and in the hosted preview check, so a store or
 * preview build always draws Bright Luvani. Each stage adds the names it
 * rebuilds; S11 needs every route and surface here.
 *
 * The list covers routes AND the surfaces that are not routes (audit H2):
 * App.tsx and RootNavigator.tsx draw them outside the navigator's screens.
 * `ALWAYS_LIGHT` (darkReady.ts) still decides the mode: a listed first scene
 * draws the new look in light.
 *
 * This file imports nothing so the rule is testable without React Native.
 */

/** Bright Luvani, or the redesign (Mélange, one theme since MF). */
export type Look = 'bright' | 'new';

/** Read as a literal, because Expo inlines EXPO_PUBLIC_ names at build time. */
export const REDESIGN_ON: boolean = process.env.EXPO_PUBLIC_LUVANI_REDESIGN === '1';

/** The surfaces that are not routes, and where each is drawn. */
export const SURFACES = {
  Onboarding: 'App.tsx:529-616, the pre-account onboarding branches',
  AuthFlow: 'App.tsx:866-877, sign in and create an account',
  Launch: 'App.tsx:949, the launch screen over the first frame',
  CelebrationTakeover: 'App.tsx:946, CelebrationHost.tsx takeovers',
  CelebrationToast: 'App.tsx:946, CelebrationHost.tsx toast',
  StartupFailed: 'App.tsx:511-521, saved learning could not be opened or restored',
  NavigatorLoading: 'RootNavigator.tsx:130-137, the navigator\'s loading view',
  LessonGate: 'RootNavigator.tsx:309-317, Lesson\'s offline and history-failed views',
  ConvoGate: 'RootNavigator.tsx:469-500, the conversation\'s offline, reload and walk views',
} as const;

/** Routes and surfaces rebuilt in Mélange. Each stage adds its own. */
export const REDESIGN_READY: ReadonlySet<string> = new Set<string>([
  // S3, the tabs: Today, Explore, Speak, Practice, Journey, and Profile and Friends.
  'Home', 'Explore', 'Tutor', 'Practice', 'MyFrench', 'Profile', 'Friends',
  // S6, Journey and keepsakes: the streak, Postcards, Your week, Goal step, Then and now, the takeovers and the phrase toast.
  'Streak', 'Postcards', 'WeekWrapped', 'GoalStep', 'ThenNow', 'CelebrationTakeover', 'CelebrationToast',
  // S7b, Settings, account and plans, with the pages only the new Settings opens.
  'Settings', 'LearningPreferences', 'Subscription', 'TutorMemory', 'Wall', 'DeleteAccount', 'Corrections', 'DataPrivacy', 'HelpAbout',
]);

/** The look a route or surface draws, given the flag and the ready list (both injectable for tests). */
export function lookFor(name: string | undefined, flag: boolean = REDESIGN_ON, ready: ReadonlySet<string> = REDESIGN_READY): Look {
  return flag && name !== undefined && ready.has(name) ? 'new' : 'bright';
}
