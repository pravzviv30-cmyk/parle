import { FadeOverlay } from '../motion/TimedExit.tsx';
import { HomeArrivalAllowed } from './HomeArrival.tsx';
import { StyleSheet, Text, View } from 'react-native';
import { Card, GhostButton } from '../components.tsx';
import { paper } from '../theme.ts';
import { boldType as type } from './boldRhythm.ts';
import { BoldButton as PillButton } from './BoldButton.tsx';
import { BoldScene } from './motion/BoldScene.tsx';
import type { PreAccountOnboardingDraft } from './preAccountDraft.ts';
import { keptPhrase, savedPhraseTasks } from './guestProgress.ts';
import { tutorTimeLine } from './firstRun/copy.ts';
import { AccountWelcome } from './AccountWelcome.tsx';
import { OnboardingFrame, OnboardingLayout } from './OnboardingLayout.tsx';
import { onboardingProgress } from './onboardingProgress.ts';
import { guestScenePhrases } from '@luvani/core';
import { useGuestHandoff } from '../controllers/useGuestHandoff.ts';
/**
 * The account keeps its own profile. Explicit adoption adds practice, never silently overwrites it.
 *
 * Come alive (README Part 5.C row 11): Keep this practice saves the natural
 * line (F757), says "Saved to your phrasebook." once the phrasebook write is
 * durable, settles the guest's finished days into the account's streak (F744),
 * and then says how much time with the tutor the server holds for this
 * account. The card names only a phrase the save writes (`savedPhraseTasks`):
 * with none, it says the practice is saved and names no phrase. `onDone(kept)`
 * tells the app whether the practice was kept, which is what opens the
 * first-run offer once (App.tsx).
 */
export function GuestAccountHandoff({
  draft,
  onDone,
  children,
  newlyCreated = false,
  onWelcomeDone,
}: {
  draft: PreAccountOnboardingDraft | null;
  /** Called once the hand-off is over: true when the practice was kept, false for Start fresh. */
  onDone: (kept: boolean, showFirstRunOffer?: boolean) => void;
  children: React.ReactNode;
  /** Only a verified signup in this visit can adopt its own anonymous draft automatically. */
  newlyCreated?: boolean;
  onWelcomeDone?: () => void;
}) {
  const { user, guest, readError, busy, error, remaining, status, saved, welcoming, welcomeLeaving, journey,
    setWelcoming, retryRead, keep, finish, continueWelcome, signOut } = useGuestHandoff({ draft, onDone, newlyCreated, onWelcomeDone });
  if (readError) return <OnboardingLayout page="account-welcome" footer={<PillButton label="Try again" onPress={retryRead} />}><Text accessibilityRole="alert" style={type.body}>{error}</Text></OnboardingLayout>;
  if (guest === null && !welcoming) return <HomeArrivalAllowed.Provider value={true}><View style={{ flex: 1 }}><View style={StyleSheet.absoluteFill}>{children}</View>{error ? <Text accessibilityRole="alert">{error}</Text> : null}</View></HomeArrivalAllowed.Provider>;
  if (guest === undefined) return <View />;
  const progress = onboardingProgress({
    page: 'account-welcome',
    five: journey.current?.onboardingVariant === 'five' || (journey.current?.onboardingVariant == null && process.env.EXPO_PUBLIC_ONBOARDING_VARIANT === 'five'),
    completed: journey.current?.onboardingCompletedSteps,
    skipped: [...(journey.current?.onboardingSkippedSteps ?? []), ...(journey.current?.quickStart ? ['reason', 'interests', 'start-level', 'confidence', 'focus', 'time'] : [])],
  });
  if (welcoming) return <HomeArrivalAllowed.Provider value={false}><View style={{ flex: 1 }}>
    <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">{children}</View>
    <FadeOverlay leaving={welcomeLeaving} onHidden={() => { setWelcoming(false); onWelcomeDone?.(); }}>
    <OnboardingFrame initialProgress={progress}>
      <AccountWelcome progress={progress} onDone={continueWelcome} />
    </OnboardingFrame>
    </FadeOverlay>
  </View></HomeArrivalAllowed.Provider>;
  if (guest === null) return <>{children}</>;
  // The time with the tutor, once saved: free on the free allowance (and on a
  // lapsed plan, which the server holds as that), on a plan otherwise, and in
  // plain minutes when only the claim's balance is known.
  const timeLine = !saved
    ? null
    : status !== null
      ? tutorTimeLine(status.secondsRemaining, status.plan === 'trial' || status.lapsed)
      : remaining !== null
        ? tutorTimeLine(remaining, null)
        : null;
  // The phrase the card names is the newest one the save writes, or none.
  const shown = savedPhraseTasks(guest).at(-1);
  const shownLine = guest.live?.scene ? guestScenePhrases(guest.live.sceneTurns ?? []).at(-1)?.fr : shown ? keptPhrase(shown) : undefined;
  return (
    <OnboardingFrame initialProgress={progress}>
    <OnboardingLayout page="account-welcome" progress={progress}
      footer={
        <PillButton
          label={saved ? 'Continue' : busy ? 'Saving…' : 'Keep this practice'}
          disabled={busy}
          onPress={() => {
            void (saved ? finish() : keep());
          }}
        />
      }
    >
      <Text accessibilityRole="header" style={[type.title, { textAlign: 'center', marginBottom: 16 }]}>
        {saved ? (shownLine ? 'Your phrase is saved.' : 'Your practice is saved.') : 'Keep this practice?'}
      </Text>
      <BoldScene kind={saved ? 'save' : busy ? 'saving' : error ? 'retry' : 'save'} width={220} />
      <Text style={[type.body, { textAlign: 'center' }]}>Signed in as {user?.email ?? 'your account'}.</Text>
      <Card style={{ marginTop: 20, gap: 16 }}>
        {shownLine ? <Text style={[type.heading, { textAlign: 'center' }]}>{shownLine}</Text> : null}
        <Text style={[type.body, { textAlign: 'center' }]}>
          {saved
            ? shownLine
              ? 'Your phrase is in Practice. Your account can sync it to another device.'
              : 'Your practice from this phone is kept with your account.'
            : shownLine
              ? 'Keep the phrase from this phone. Your account’s existing learning and preferences stay yours.'
              : 'Keep the practice from this phone. Your account’s existing learning and preferences stay yours.'}
        </Text>
        {timeLine !== null && <Text style={[type.bodyStrong, { textAlign: 'center' }]}>{timeLine}</Text>}
      </Card>
      {!saved && (
        <GhostButton
          label="Start fresh"
          disabled={busy}
          onPress={() => {
            void finish();
          }}
        />
      )}
      <GhostButton
        label="Sign out"
        disabled={busy}
        onPress={() => {
          signOut();
        }}
      />
      {error !== '' ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[type.body, { color: paper.ink, marginTop: 20 }]}
        >
          {error}
        </Text>
      ) : null}
    </OnboardingLayout>
    </OnboardingFrame>
  );
}
