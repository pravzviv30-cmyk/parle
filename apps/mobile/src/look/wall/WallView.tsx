/**
 * The plans wall in the new look (stage 6 S7b; boards Minutes and States).
 * It takes WallScreen's props, calls `useWallController` once above any
 * early return, and renders only what it returns: it never buys, restores or
 * asks a store itself. `wallLookModel.ts` decides the state; `WallBody` draws
 * it with no navigator or controller, so the browser pass can show it on
 * fixtures (dev/lookWallPreview.tsx).
 *
 * `outOfTime` is the one prop WallScreen lacks: the wall opened from a refusal
 * shows the state's own out-of-time words, which a container outside look/
 * reads from `purchases/outOfTime.ts` and passes in.
 */
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { latestCatalogue } from '../../wall/catalogue.ts';
import { lockBrief, pendingDetail, successSummary } from '../../wall/trialPaywall.ts';
import { offerForTier } from '../../wall/wallPlans.ts';
import { wallAccount } from '../../wall/wallAccount.ts';
import { LOCK_BRIEFS, PLAN_MONTHLY, PLAN_WEEKLY, PLAN_YEARLY, PLANS_PRIVACY, PLANS_RESTORE, PLANS_TERMS } from '../../wall/wallCopy.ts';
import { useWallController, type WallControllerInput } from '../../wall/useWallController.ts';
import type { WallEntry } from '../../wall/wallPages.ts';
import { LOCAL_CALENDAR } from '../../reminders/plan.ts';
import { trialReminderSlot } from '../../reminders/trialReminder.ts';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card } from '../parts/Card.tsx';
import { Chip } from '../parts/Chip.tsx';
import { Note } from '../parts/Note.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { OutOfTimeCard } from '../plans/OutOfTimeCard.tsx';
import { wallLook, type WallAct, type WallLook, type WallLookInput } from './wallLookModel.ts';

export type WallViewProps = {
  entry: WallEntry;
  feature?: WallControllerInput['feature'];
  unlock?: 'collections' | null;
  onLeave: () => void;
  onStartSpeaking: (canResume: boolean) => void;
  onOpenPractice: () => void;
  onOpenBank: () => void;
  onOpenPolicy: () => void;
  onOpenTerms: () => void;
  /** The refusal's own words, from a container outside look/ (entry 'refused'). */
  outOfTime?: { title: string; message: string } | null;
};

const PERIOD = { year: PLAN_YEARLY, month: PLAN_MONTHLY, week: PLAN_WEEKLY } as const;

export function WallView({ entry, feature = null, unlock = null, onLeave, onStartSpeaking, onOpenPractice, onOpenPolicy, onOpenTerms, outOfTime = null }: WallViewProps) {
  const w = useWallController({ entry, feature, unlock, onLeave, onStartSpeaking });
  const catalogue = latestCatalogue();
  const row = w.planRows?.find((r) => r.offers.some((o) => o.productId === w.showing)) ?? null;
  const offers = w.planRows?.flatMap((r) => r.offers) ?? [];
  const reminderAt = w.reminder.scheduled && w.reminder.endsAt !== null ? trialReminderSlot(w.reminder.endsAt, Date.now(), LOCAL_CALENDAR)?.at ?? null : null;
  const summary = w.success === null ? null : successSummary({
    success: w.success, offer: w.receiptOffer, catalogue, plan: w.confirmedGrant?.plan ?? null,
    endsAt: w.reminder.endsAt ?? (w.confirmedGrant?.periodEnd ? Date.parse(w.confirmedGrant.periodEnd) : null),
    reminderScheduled: w.reminder.scheduled, reminderAt,
  });
  const input: WallLookInput = {
    entry, locked: entry === 'locked' && (feature !== null || unlock !== null), ownsWall: w.ownsWall, pendingRead: w.pendingRead,
    success: summary, confirmedGrant: w.confirmedGrant !== null, holding: w.holding, granted: w.granted, grantReadPending: w.grantReadPending,
    pending: w.pendingPurchase === null ? null : { deferred: w.pendingPurchase.deferred === true, detail: pendingDetail(w.message) },
    unavailable: w.unavailable, loading: w.loading, page: w.page, trial: w.trial !== null, label: w.label,
    chosenName: w.chosen?.name ?? null, ownPlan: w.ownPlan, busy: w.busy, morph: w.morph, offer: w.offerView,
    periods: (row?.offers ?? []).map((o) => ({ productId: o.productId, label: PERIOD[o.period], chosen: o.productId === w.showing })),
    tiers: (w.planRows ?? []).flatMap((r) => { const o = offerForTier(r, w.chosen); return o ? [{ productId: o.productId, label: r.name, chosen: r === row }] : []; }),
    account: wallAccount(w.status, catalogue, Date.now()),
    brief: entry === 'locked' && unlock === 'collections' ? { title: LOCK_BRIEFS.collections.title, line: LOCK_BRIEFS.collections.line } : lockBrief(entry, feature),
    notice: w.notice, outOfTime,
  };
  const act = (a: WallAct) => {
    switch (a) {
      case 'leave': return w.leave();
      case 'leavePractice': return w.leave('back', onOpenPractice);
      case 'speak': return w.leave('speak');
      case 'forward': return input.ownPlan && w.action === 'buy' ? undefined : w.forward();
      case 'retry': case 'retryAllowance': return w.setRetry((n) => n + 1);
      case 'recheckPending': return w.setPendingAttempt((n) => n + 1);
      case 'checkPurchase': return void w.checkAcceptedPurchase();
      case 'startAgain': return void w.startAgain();
      case 'restore': return w.onRestore();
    }
  };
  const select = (productId: string) => { const o = offers.find((x) => x.productId === productId); if (o) w.onSelect(o); };
  return <WallBody state={wallLook(input)} input={input} actions={{ act, select, terms: onOpenTerms, policy: onOpenPolicy }} />;
}

export type WallActions = { act: (a: WallAct) => void; select: (productId: string) => void; terms: () => void; policy: () => void };

/** The wall drawn from its model: no navigator, no controller. */
export function WallBody({ state, input, actions }: { state: WallLook; input: Pick<WallLookInput, 'periods' | 'tiers' | 'account' | 'busy'>; actions: WallActions }) {
  const { colours: c } = useLook();
  const t = lookText();
  const p = state.primary;
  const secondary = state.quiet.length + (state.restore ? 1 : 0) > 0 ? <View style={{ gap: 4 }}>
    {state.quiet.map((q) => <QuietButton key={q.label} label={q.label} disabled={input.busy && q.act !== 'leave' && q.act !== 'leavePractice'} onPress={() => actions.act(q.act)} />)}
    {state.restore || state.offer ? <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
      {state.restore ? <LinkButton label={PLANS_RESTORE} disabled={input.busy || state.selectionDisabled} onPress={() => actions.act('restore')} /> : null}
      <LinkButton label={PLANS_TERMS} onPress={actions.terms} />
      <LinkButton label={PLANS_PRIVACY} onPress={actions.policy} />
    </View> : null}
  </View> : undefined;
  return <Page header={state.close ? <ScreenHeader onBack={() => actions.act('leave')} /> : undefined}
    primary={p ? { label: p.label, waiting: p.waiting, disabled: p.disabled, onPress: () => actions.act(p.act) } : undefined} secondary={secondary}>
    {state.cloud ? <CloudSlot mood={state.cloud.mood} pose={state.cloud.pose} item={state.cloud.item} ground="ground" size={140} frame={{ alignItems: 'center', marginTop: 8 }} /> : null}

    {state.outOfTime ? <OutOfTimeCard look={state.outOfTime} onAct={(a) => actions.act(a === 'plans' ? 'forward' : 'leave')} /> : null}

    {state.title ? <Text accessibilityRole="header" style={[t.display('title3'), { color: c.ink }]}>{state.title}</Text> : null}
    {state.line ? <Text accessibilityLiveRegion="polite" style={[t.body('body'), { color: state.blocks ? c.muted : c.ink }]}>{state.line}</Text> : null}

    {state.blocks ? <View style={{ gap: 12 }}>
      <Skeleton height={56} /><Skeleton height={44} width="60%" /><Skeleton height={160} /><Skeleton height={20} width="80%" />
    </View> : null}

    {state.summaryTone === 'sun' ? <Card sun>
      {state.rows.map((r) => <View key={r.key} style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center' }}>
        <Text style={[t.body('body'), { color: c.inkOnAccent }]}>{r.key}</Text>
        <Text style={[t.bold('body'), { color: c.inkOnAccent }]}>{r.value}</Text>
      </View>)}
    </Card> : null}
    {state.footnote ? <Text style={[t.body('small'), { color: c.muted }]}>{state.footnote}</Text> : null}

    {state.offer ? <>
      {input.account ? <Card quiet>
        <Text style={[t.bold('body'), { color: c.ink }]}>{input.account.title}</Text>
        {input.account.lines.map((l) => <Text key={l} style={[t.body('small'), { color: c.muted }]}>{l}</Text>)}
      </Card> : null}
      {input.tiers.length > 1 ? <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
        {input.tiers.map((o) => <Chip key={o.productId} label={o.label} on={o.chosen} disabled={state.selectionDisabled} onPress={() => actions.select(o.productId)} />)}
      </View> : null}
      {input.periods.length > 1 ? <View accessibilityRole="radiogroup" accessibilityLabel="Billing period" style={{ flexDirection: 'row', gap: 8 }}>
        {input.periods.map((o) => <Chip key={o.productId} label={o.label} on={o.chosen} disabled={state.selectionDisabled} onPress={() => actions.select(o.productId)} />)}
      </View> : null}
      <Card>
        {state.offer.lead ? <Text style={[t.body('body'), { color: c.ink }]}>{state.offer.lead}</Text> : null}
        <Text style={[t.display('title3'), { color: c.ink }]}>{state.offer.billed}</Text>
        <Text style={[t.body('small'), { color: c.muted }]}>{state.offer.detail}</Text>
        {state.offer.benefits.map((b) => <Text key={b} style={[t.body('body'), { color: c.ink }]}>{b}</Text>)}
      </Card>
    </> : null}
    {state.notice ? <Note bad={state.notice.danger}>{state.notice.title ? `${state.notice.title}. ${state.notice.body}` : state.notice.body}</Note> : null}
    {state.offer ? <Text style={[t.body('small'), { color: c.muted }]}>{state.offer.disclosure}</Text> : null}
  </Page>;
}
