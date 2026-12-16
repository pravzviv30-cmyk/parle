/**
 * The Streak page in the new look (stage 6 S6, Streak batch 6a). The container
 * reads through `game/useStreakLookData.ts` (StreakScreen's reads, unchanged);
 * `streakModel.ts` decides the state, Cloud and the one filled button; every
 * word is `game/copy.ts`'s and `streakScreenView.ts`'s. The week is said with
 * Profile's Monday-first sentence, never a loss line. No red, no countdown.
 */
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { GAME_COPY } from '../../game/copy.ts';
import { WEEKDAY_LETTERS, monthWeeks, type DayCellView } from '../../game/streakScreenView.ts';
import { useStreakLookData, type StreakLookData } from '../../game/useStreakLookData.ts';
import { NUDGE_COPY } from '../../settings/streakNudge.ts';
import { TUTOR_OFFLINE } from '../../tutor/gate.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { cloudGroundAllowed } from '../cloud/cloudModel.ts';
import { BackMark, GoMark } from '../marks/Marks.tsx';
import { Bar } from '../parts/Bar.tsx';
import { IconButton, LinkButton } from '../parts/Buttons.tsx';
import { Card } from '../parts/Card.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Note } from '../parts/Note.tsx';
import { Option } from '../parts/Option.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { lookRadii } from '../tokens.ts';
import { streakLook } from './streakModel.ts';

export function StreakView() {
  return <StreakBody data={useStreakLookData()} />;
}

export function StreakBody({ data }: { data: StreakLookData }) {
  const { mode, room, colours: c } = useLook();
  const t = lookText();
  const copy = GAME_COPY.streakScreen;
  const a = data.actions;
  const s = data.screen;
  const look = streakLook({ read: data.read, running: s?.hero.running ?? false, repair: s?.repair != null });
  const header = <ScreenHeader title={copy.title} onBack={a.back} />;

  if (look.state === 'loading' || look.state === 'unread' || s === null) {
    if (look.state === 'unread') return <Page header={header} primary={{ label: copy.retry, onPress: a.retry }}>
      {look.cloud ? <View style={{ alignItems: 'center' }}><CloudSlot mood={look.cloud.mood} pose={look.cloud.pose} size={140} ground={look.cloud.ground} /></View> : null}
      <Note bad>{copy.unread}</Note>
    </Page>;
    return <Page header={header}><View accessible accessibilityLabel="Loading" style={{ gap: 12 }}><Skeleton height={240} /><Skeleton height={80} /><Skeleton height={320} /></View></Page>;
  }

  const { hero, month } = s;
  const cell = (d: DayCellView | null, key: string, ink: string = c.ink) => <View key={key} accessible={d !== null} accessibilityLabel={d?.label} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
    {d ? <>
      <Text aria-hidden style={[d.today ? t.bold(13) : t.body(13), { color: ink }]}>{d.mark}</Text>
      <View aria-hidden style={{ width: 28, height: 28, borderRadius: lookRadii.pill,
        backgroundColor: d.state === 'practised' ? ink : d.state === 'covered' ? c.surface : 'transparent',
        borderWidth: d.state === 'ahead' ? 0 : 2, borderColor: ink }} />
    </> : null}
  </View>;
  // No scene is named before its read answers; a failed read offers to read again (P1).
  const start = look.primary !== 'start' ? undefined
    : data.missionsFailed ? { label: copy.retry, onPress: a.retryScenes }
    : data.start !== null ? { label: data.start, onPress: a.startFirst, waiting: data.checking, waitingLabel: TUTOR_OFFLINE.checking } : undefined;

  return <Page header={header} primary={start}>
    {/* The band: the sun in both themes (P7). */}
    <Card sun>
      <View accessible accessibilityLabel={hero.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          {hero.running ? <>
            <Text style={[t.display(52), { color: c.inkOnAccent }]}>{hero.count}</Text>
            <Text style={[t.bold(16), { color: c.inkOnAccent }]}>{GAME_COPY.streak.label}</Text>
          </> : <Text style={[t.display(28), { color: c.inkOnAccent }]}>{hero.words}</Text>}
          {hero.longest !== null ? <Text style={[t.body(13), { color: c.inkOnAccent }]}>{hero.longest}</Text> : null}
          <Text style={[t.body(13), { color: c.inkOnAccent }]}>{hero.lifetime}</Text>
        </View>
        {look.cloud && look.cloud.ground === 'sun' ? <CloudSlot mood={look.cloud.mood} pose={look.cloud.pose} size={110} ground="sun" /> : null}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>{s.week.map((d) => cell(d, d.day, c.inkOnAccent))}</View>
      {data.week ? <Text style={[t.body(15), { color: c.inkOnAccent, textAlign: 'center' }]}>{data.week}</Text> : null}
    </Card>

    {look.primary === 'start' && data.missionsFailed ? <Note bad>{copy.scenesUnread}</Note> : null}
    {data.heldBack ? <Note>{TUTOR_OFFLINE.body}</Note> : null}

    {s.repair !== null ? <Card>
      {look.cloud && look.cloud.ground === 'surface' ? <CloudSlot mood={look.cloud.mood} pose={look.cloud.pose} size={72} ground="surface" /> : null}
      <Text accessibilityRole="header" style={[t.bold(18), { color: c.ink }]}>{s.repair.title}</Text>
      <Text style={[t.body(15), { color: c.muted }]}>{s.repair.line}</Text>
      <Bar done={s.repair.done} total={s.repair.needed} label={s.repair.progress} />
      <Text style={[t.body(13), { color: c.muted }]}>{s.repair.progress}</Text>
    </Card> : null}

    {s.freezeCard !== null ? <Card>
      <Text style={[t.bold(16), { color: c.ink }]}>{s.freezeCard.title}</Text>
      <Text style={[t.body(13), { color: c.muted }]}>{s.freezeCard.sub}</Text>
      <Text style={[t.body(14), { color: c.ink }]}>{s.freezeCard.line}</Text>
      {s.freezeCard.returns ? <Text style={[t.body(14), { color: c.ink }]}>{s.freezeCard.returns}</Text> : null}
      {s.freezeCard.upsell ? <LinkButton label={s.freezeCard.upsell} onPress={a.openPlans} /> : null}
    </Card> : null}

    {s.repairForSubscribers !== null ? <Card>
      <Text style={[t.body(15), { color: c.ink }]}>{s.repairForSubscribers.line}</Text>
      <LinkButton label={s.repairForSubscribers.action} onPress={a.openPlans} />
    </Card> : null}

    <Text accessibilityRole="header" style={[t.bold(17), { color: c.ink }]}>{copy.nextHead}</Text>
    <Card>
      <Text style={[t.bold(15), { color: c.ink }]}>{s.milestone.title}</Text>
      <Bar done={Math.round(s.milestone.fraction * 100)} total={100} label={s.milestone.progress} />
      <Text style={[t.body(13), { color: c.muted }]}>{s.milestone.progress}</Text>
    </Card>

    {look.foldCloud && cloudGroundAllowed(mode, room, look.foldCloud.ground) ? <View style={{ marginBottom: -16 }}><CloudSlot mood={look.foldCloud.mood} pose={look.foldCloud.pose} host="peek" size={80} ground={look.foldCloud.ground} /></View> : null}
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[t.bold(17), { color: c.ink }]}>{month.title}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {month.canGoBack ? <IconButton label={copy.previousMonth} onPress={() => a.month(-1)} icon={<BackMark size={20} />} /> : null}
          {month.canGoForward ? <IconButton label={copy.nextMonth} onPress={() => a.month(1)} icon={<GoMark size={20} />} /> : null}
        </View>
      </View>
      <View aria-hidden style={{ flexDirection: 'row' }}>{WEEKDAY_LETTERS.map((l, n) => <Text key={n} style={[t.body(12), { flex: 1, textAlign: 'center', color: c.muted }]}>{l}</Text>)}</View>
      {monthWeeks(month.leading, month.cells).map((row, n) => <View key={n} style={{ flexDirection: 'row' }}>{row.map((d, i) => cell(d, `${n}:${i}`))}</View>)}
      {/* "How a day counts" is the calendar card's last line. */}
      <Text style={[t.bold(15), { color: c.ink, marginTop: 8 }]}>{copy.howTitle}</Text>
      <Text style={[t.body(14), { color: c.muted }]}>{copy.howLine}</Text>
    </Card>

    {data.nudge !== null ? <>
      <Option single={false} label={NUDGE_COPY.title} detail={`${NUDGE_COPY.line} ${data.nudge.note}`} chosen={data.nudge.on}
        onPress={() => { if (!data.nudge!.busy) data.nudge!.toggle(!data.nudge!.on); }} />
      {data.nudge.trouble ? <Note>{data.nudge.trouble}</Note> : null}
    </> : null}
  </Page>;
}

