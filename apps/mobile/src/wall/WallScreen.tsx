import { StyleSheet, Text, View } from 'react-native';

import { useMainAppearance } from '../main/MainAppearance.tsx';
import { space, type, corner } from '../theme.ts';

import { IconAction, PillButton } from '../components.tsx';
import { Illustration } from '../art/flat/Illustration.tsx';
import { ScreenHeader, ScrollScreen } from '../layout.tsx';
import { LOCAL_CALENDAR } from '../reminders/plan.ts';
import { trialReminderSlot } from '../reminders/trialReminder.ts';
import { latestCatalogue } from './catalogue.ts';
import { WallPlansAtButton, WallPlansPage } from './WallPlansPage.tsx';
import { WallYoursPage } from './WallYoursPage.tsx';
import { WallCta, WallLinks, WallNotice, WallSecondary, WallTextLink, WallTopRow, wallType } from './WallParts.tsx';
import {
  PAYWALL_CHECK_AGAIN, PAYWALL_LOADING, PAYWALL_PENDING_TITLE, PAYWALL_START_AGAIN, PAYWALL_TRY_AGAIN, PAYWALL_UNAVAILABLE_BODY, PAYWALL_UNAVAILABLE_TITLE,
  LOCK_BRIEFS, SUCCESS_FOOTNOTE, SUCCESS_TITLE, WALL_LEAVE, YOURS_DECLINE,
} from './wallCopy.ts';
import { wallAccount } from './wallAccount.ts';
import { lockBrief, pendingCheckoutNotice, pendingDetail, successSummary } from './trialPaywall.ts';
import type { WallEntry } from './wallPages.ts';
import { useWallController, type WallControllerInput } from './useWallController.ts';

/**
 * The subscription wall: two pages, what you get and then the plans, or one
 * page when there is nothing to sell.
 *
 * The frame owns the paging, the one primary button and the two analytics
 * events. Every page under it is null gates and a stylesheet, and every decision
 * either page draws was made in a module a test can call, because apps/mobile
 * has no renderer.
 *
 * 2026-09-27, notebook Phase 6-E: the map and French pages left, and with them
 * the wall's disk reads. The first page needs no store and no progress at all,
 * which is not a convenience: the purchase half cannot be switched on until the
 * RevenueCat keys exist, and a wall nobody could look at until then is a wall
 * nobody could correct. So the first page stands alone, on web as well, and ends
 * on the free promise when there is nothing to sell.
 *
 * `onOpenBank` is still accepted because the navigator hands it over, and it
 * opened the phrase bank from the retired French page. Nothing here uses it now.
 */
export function WallScreen({
  entry,
  feature = null,
  unlock = null,
  onLeave,
  onStartSpeaking,
  onOpenPractice,
  onOpenPolicy,
  onOpenTerms,
  startSpeakingLabel = 'Start speaking',
}: {
  entry: WallEntry;
  /** The locked feature that opened this wall (F910), or null. */
  feature?: WallControllerInput['feature'];
  /** Explore's plan lock, which is no feature: the collections brief, with Core chosen. */
  unlock?: 'collections' | null;
  onLeave: () => void;
  onStartSpeaking: (canResume: boolean) => void;
  onOpenPractice: () => void;
  onOpenBank: () => void;
  onOpenPolicy: () => void;
  onOpenTerms: () => void;
  startSpeakingLabel?: string;
}) {
  const { colors, mode } = useMainAppearance();
  const {
    ownsWall, pendingRead, setPendingAttempt, leave, success, holding, reminder, chosen, receiptOffer,
    confirmedGrant, granted, grantReadPending, setRetry, pendingPurchase, message, busy, checkAcceptedPurchase,
    startAgain, purchaseAccepted, notice, onRestore, label, cta, morph, action,
    forward, offerView, page, storeHasPlans, planRows, status, showing, trial,
    onSelect, unavailable, loading, ownPlan,
  } = useWallController({ entry, feature, unlock, onLeave, onStartSpeaking });

  if (!ownsWall) return (
    <ScrollScreen header={<ScreenHeader title="Speaking plans" />}>
      <Text style={[type.body, { color: colors.muted }]}>The account changed. Open plans again from your profile.</Text>
      <PillButton label="Back to practice" onPress={onLeave} />
    </ScrollScreen>
  );
  if (pendingRead !== 'ready') return (
    <ScrollScreen header={<ScreenHeader title="Checking purchase status" />}>
      <Text style={[type.body, { color: colors.muted }]}>{pendingRead === 'loading' ? 'Checking whether a purchase is already in progress on this phone.' : 'Your purchase status on this phone could not be read. Try again before opening another store purchase.'}</Text>
      {pendingRead === 'unread' && <IconAction layout="inline" icon="refresh" label="Check purchase status again" onPress={() => setPendingAttempt(value => value + 1)} />}
      <PillButton label="Back to practice" onPress={() => leave('back', onOpenPractice)} />
    </ScrollScreen>
  );
  // The success page shows once the pill has held its check, or at once when
  // the purchase was confirmed some other way. The purchase moment above is
  // published under exactly this condition, and nowhere else. No close mark:
  // the one way on is the button.
  if (success !== null && !holding) {
    const reminderAt = reminder.scheduled && reminder.endsAt !== null ? trialReminderSlot(reminder.endsAt, Date.now(), LOCAL_CALENDAR)?.at ?? null : null;
    const summary = successSummary({
      success, offer: receiptOffer, catalogue: latestCatalogue(), plan: confirmedGrant?.plan ?? null,
      endsAt: reminder.endsAt ?? (confirmedGrant?.periodEnd ? Date.parse(confirmedGrant.periodEnd) : null),
      reminderScheduled: reminder.scheduled, reminderAt,
    });
    return (
      <ScrollScreen ground={colors.background} topGap={0} bottom="inset" header={<WallTopRow />}
        footer={<View style={st.footer}>
          <WallCta label={startSpeakingLabel} onPress={() => leave('speak')} />
          <Text style={[wallType.detail, { color: colors.muted }]}>{SUCCESS_FOOTNOTE}</Text>
        </View>}>
        <View style={st.body}>
          <Text accessibilityRole="header" style={[wallType.headline, { color: colors.text }]}>{SUCCESS_TITLE}</Text>
          <Text style={[wallType.body, st.centred, { color: colors.muted }]}>{summary.body}</Text>
          <View style={[st.summary, { backgroundColor: colors.surface }]}>
            {summary.rows.map((row, at) => (
              <View key={row.key} style={[st.summaryRow, at > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                <Text style={[wallType.line, { color: colors.muted }]}>{row.key}</Text>
                <Text style={[wallType.line, { color: colors.text }]}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollScreen>
    );
  }

  // While the pill is answering its own purchase, the plans page stays: the
  // store's sheet sits over it, and then the pill turns until the server
  // confirms. A failure or a delay ends that, and the pages below take over.
  if (holding) return plansScreen();

  // A confirmed store action remains confirmed even if its separate allowance
  // read fails. Do not return to Buy or guess the selected card's totals.
  if (granted) {
    return (
      <ScrollScreen bottom="inset" ground={colors.background} header={<ScreenHeader ink={colors.text} back={{ onPress: () => leave() }} title="Your purchase is confirmed" />}
        footer={<PillButton label="Back to practice" tone="brand" onPress={() => leave('back', onOpenPractice)} />}>
        <Text accessibilityLiveRegion="polite" style={[type.title, { color: colors.text }]}>
          {grantReadPending ? 'Checking your speaking allowance.' : 'We couldn’t read your speaking allowance.'}
        </Text>
        <Text style={[type.body, { color: colors.text, marginTop: space(3) }]}>Your purchase or restore was confirmed. Please do not buy again. Free local practice is available while we check your plan.</Text>
        <IconAction layout="inline" icon="refresh" busy={grantReadPending} label="Check my allowance again" disabled={grantReadPending} onPress={() => setRetry((value) => value + 1)} />
      </ScrollScreen>
    );
  }

  if (pendingPurchase !== null) return (
    <ScrollScreen ground={colors.background} topGap={0} bottom="inset" header={<WallTopRow onPress={() => leave()} />}
      footer={<View style={st.footer}>
        <WallNotice notice={pendingCheckoutNotice(pendingPurchase.deferred === true) ?? { title: PAYWALL_PENDING_TITLE, body: 'A store purchase was started on this phone. Its matching paid plan has not been confirmed. Please do not buy again. Free local practice is available while confirmation catches up.', danger: false }} />
        {pendingDetail(message) !== null && <Text accessibilityLiveRegion="polite" style={[wallType.detail, { color: colors.muted }]}>{pendingDetail(message)}</Text>}
        <WallCta label={PAYWALL_CHECK_AGAIN} dim={busy ? 0.6 : 1} disabled={busy} state={busy ? 'busy' : 'idle'} onPress={() => void checkAcceptedPurchase()} />
        <WallSecondary label={PAYWALL_START_AGAIN} disabled={busy} onPress={() => void startAgain()} />
        <WallLinks onTerms={onOpenTerms} onPrivacy={onOpenPolicy} />
      </View>}>
      <View style={st.body}>
        {purchaseAccepted && <Text style={[wallType.line, st.centred, { color: colors.muted }]}>The store accepted the purchase; its speaking allowance is still being checked.</Text>}
      </View>
    </ScrollScreen>
  );

  // A missing native store must never become a blank page. The wall reads no
  // progress any more, so the store is the one thing it waits for.
  // A plans page with nothing it can price is the unavailable state, never an empty page.
  if (unavailable || loading) {
    return (
      <ScrollScreen ground={colors.background} topGap={0} bottom="inset" center={unavailable} header={<WallTopRow onPress={unavailable ? () => leave('back', onOpenPractice) : () => leave()} />}
        footer={<View style={st.footer}>
          {loading && <WallCta label={PAYWALL_LOADING} dim={0.45} disabled onPress={() => {}} />}
          {notice !== null && <WallNotice notice={notice} />}
          <WallLinks onRestore={unavailable ? onRestore : undefined} restoreDisabled={busy} onTerms={onOpenTerms} onPrivacy={onOpenPolicy} />
        </View>}
      >
        {loading
          ? <WallPlansPage rows={[]} catalogue={null} account={null} selected={null} trial={null} offer={null} loading onSelect={() => {}} />
          : <View style={[st.body, st.unavailable]}>
            <Illustration name="state-offline" fit="small" />
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[wallType.stateTitle, { color: colors.text }]}>{PAYWALL_UNAVAILABLE_TITLE}</Text>
            <Text style={[wallType.body, st.centred, { color: colors.muted }]}>{PAYWALL_UNAVAILABLE_BODY}</Text>
            <WallSecondary label={PAYWALL_TRY_AGAIN} disabled={busy} onPress={() => setRetry((value) => value + 1)} />
            {/* The one clear way back to free practice; `leave` records wall_left once. */}
            <WallTextLink label={YOURS_DECLINE} onPress={() => leave('back', onOpenPractice)} />
          </View>}
      </ScrollScreen>
    );
  }

  return plansScreen();

  /**
   * The wall's own pages: what stays yours, then the plans. A declaration, so
   * it is drawn from two places: as the wall's ordinary page here, and above,
   * while the pill answers the purchase it started.
   */
  function plansScreen() {
    return (
      <ScrollScreen
        ground={colors.background}
        topGap={0}
        bottom="inset"
        header={<WallTopRow onPress={() => leave()} />}
        footer={
          <View style={st.footer}>
            {page === 'plans' && notice !== null && <WallNotice notice={notice} />}
            <WallCta
              label={label}
              dim={cta.dim}
              // While it answers its own purchase the button keeps its fill and
              // waits in place (`state`). Nothing to buy until a way to pay is
              // chosen: a purchase needs a product id.
              state={morph}
              disabled={(busy && morph === 'idle') || (action === 'buy' && (chosen === null || ownPlan))}
              onPress={forward}
            />
            {page === 'plans' && <WallPlansAtButton disclosure={offerView?.disclosure ?? null} busy={busy} onRestore={onRestore} onOpenTerms={onOpenTerms} onOpenPolicy={onOpenPolicy} />}
            {/* D24: the wall opens on its own now (on launch, on a locked feature), so declining is said in words too, beside the close mark. */}
            {page === 'plans' && <WallTextLink label={WALL_LEAVE} onPress={() => leave()} />}
            {page !== 'plans' && notice !== null && <Text accessibilityLiveRegion="polite" style={[wallType.detail, { color: colors.text }]}>{notice.body}</Text>}
          </View>
        }
      >
        {page === 'yours' && <WallYoursPage canBuy={storeHasPlans} onLeave={() => leave()} />}
        {page === 'plans' && planRows !== null && (
          <WallPlansPage
            rows={planRows}
            catalogue={latestCatalogue()}
            account={wallAccount(status, latestCatalogue(), Date.now())}
            standing={status}
            brief={entry === 'locked' && unlock === 'collections' ? { title: LOCK_BRIEFS.collections.title, line: LOCK_BRIEFS.collections.line } : lockBrief(entry, feature)}
            selected={showing}
            trial={trial}
            offer={offerView}
            busy={busy || holding}
            onSelect={onSelect}
          />
        )}
      </ScrollScreen>
    );
  }
}

const st = StyleSheet.create({
  footer: { paddingTop: space(3), gap: 10 },
  body: { paddingHorizontal: space(2), paddingTop: space(5), gap: space(3) },
  centred: { textAlign: 'center' },
  unavailable: { alignItems: 'stretch', gap: space(4) },
  summary: { ...corner.card, paddingHorizontal: space(4), marginTop: space(3) },
  summaryRow: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space(3) },
});
