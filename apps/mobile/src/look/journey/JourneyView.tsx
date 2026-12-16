/**
 * Journey in the new look (stage 6 S3, You.dc.html, the Journey cells). The
 * container reads through `tabs/useJourneyLookData.ts` (MyFrenchTab's reads,
 * unchanged); `journeyModel.ts` decides the state, Cloud and how the locked
 * sections fold; every word is `journey/journeyView.ts`'s.
 */
import { Fragment, type ReactNode } from 'react';
import { lookRadii } from '../tokens.ts';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { DayCount } from '../../progress/DayCount.tsx';
import { MY_FRENCH_RETRY, MY_FRENCH_UNREAD } from '../../myfrench/copy.ts';
import { TUTOR_OFFLINE } from '../../tutor/gate.ts';
import { CAN_DO_HEADING, JOURNEY_TITLE, PRACTISE, SEE_ALL, SOUNDS_HEADING, STAGE_HEADING, STAGE_INTRO, THEN_NOW_HEADING, THEN_NOW_SUBTITLE, WEEK_HEADING, segmentsText } from '../../journey/journeyView.ts';
import { useJourneyLookData, type JourneyLookData } from '../../tabs/useJourneyLookData.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { FlameMark, OkMark, SavedMark } from '../marks/Marks.tsx';
import { Bar } from '../parts/Bar.tsx';
import { IconButton, LinkButton } from '../parts/Buttons.tsx';
import { Card, LeadCard } from '../parts/Card.tsx';
import { Chip, Pill } from '../parts/Chip.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { Tile } from '../parts/Tile.tsx';
import { lookText } from '../parts/text.ts';
import { BadgesSheetBody } from './BadgesSheet.tsx';
import { canDoGroups, journeyScreen, type JourneySlot } from './journeyModel.ts';

/** What the body draws: the container's data, without the hook. */
export type JourneyBodyData = Omit<JourneyLookData, 'badges'> & { badges: boolean };

export function JourneyView() {
  return <JourneyBody data={useJourneyLookData()} />;
}

export function JourneyBody({ data, sheet = true }: { data: JourneyBodyData; /** The badges sheet reads the game layer; previews leave it out. */ sheet?: boolean }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const screen = journeyScreen({ read: data.read, empty: data.empty, sections: data.sections });
  const a = data.actions;
  const heading = (title: string, link?: { label: string; onPress: () => void }) => <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
    <Text accessibilityRole="header" style={[t.bold(17), { color: c.ink }]}>{title}</Text>
    {link ? <LinkButton label={link.label} onPress={link.onPress} /> : null}
  </View>;
  const header = <ScreenHeader title={JOURNEY_TITLE} trailing={<IconButton label="Profile" onPress={a.openProfile} icon={data.initial ? <Text aria-hidden style={[t.bold(16), { color: c.ink }]}>{data.initial}</Text>
    : <View aria-hidden style={{ width: 6, height: 6, borderRadius: lookRadii.pill, backgroundColor: c.ink }} />} />} />;

  if (screen.state === 'loading') {
    return <Page header={header}><View accessible accessibilityLabel="Loading" style={{ gap: 12 }}><Skeleton height={180} /><Skeleton height={120} /><Skeleton height={120} /></View></Page>;
  }
  if (screen.state === 'unread') {
    return <Page header={header} primary={{ label: MY_FRENCH_RETRY, onPress: a.retry }}>
      <Note bad>{MY_FRENCH_UNREAD}</Note>
      <DayCount weekly />
    </Page>;
  }
  if (screen.state === 'new') {
    return <Page header={header} primaryIn="lead" primary={{ label: data.start.start, onPress: a.startFirst, waiting: data.checking, waitingLabel: TUTOR_OFFLINE.checking }}>
      <LeadCard>
        {data.start.picked ? <Text style={[t.caps(), { color: c.inkOnAccent }]}>{data.start.picked}</Text> : null}
        {screen.cloud ? <View aria-hidden><CloudSlot mood={screen.cloud.mood} pose={screen.cloud.pose} size={150} ground={theme === 'citron' ? 'sun' : 'action'} /></View> : null}
        <Text accessibilityRole="header" style={[t.display(28), { color: c.inkOnAccent, textAlign: 'center' }]}>{data.start.title}</Text>
        <Text style={[t.body(15), { color: c.inkOnAccent, textAlign: 'center' }]}>{data.start.body}</Text>
      </LeadCard>
      {data.heldBack ? <Note>{TUTOR_OFFLINE.body}</Note> : null}
    </Page>;
  }

  const { band, stages, canDo, thenNow, yourFrench, sounds, progress, week } = data;
  const open = new Set(screen.open);
  // S6, change 7: what you can now say leads, then Then and now; level, XP and the streak follow, smaller, with the weekly line.
  const slot: Record<JourneySlot, () => ReactNode> = {
    band: () => <>
    <Card>
      {data.weekLine ? <Text style={[t.bold(15), { color: c.ink }]}>{data.weekLine}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          {band.eyebrow ? <Text style={[t.caps(), { color: c.muted }]}>{band.eyebrow}</Text> : null}
          {band.level ? <Text style={[t.body(13), { color: c.ink }]}>{band.level.title}, {band.level.xp}</Text> : null}
        </View>
        {screen.cloud ? <View aria-hidden><CloudSlot mood={screen.cloud.mood} pose={screen.cloud.pose} size={56} ground="ground" /></View> : null}
      </View>
      {band.level ? <Bar done={Math.round(band.level.fraction * 100)} total={100} label={band.level.barLabel} /> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {band.stats.map((s) => <View key={s.key} accessible accessibilityLabel={`${s.value} ${s.label}`} style={{ flex: 1 }}>
          <Text style={[t.bold(15), { color: c.ink }]}>{s.value}</Text>
          <Text style={[t.body(12), { color: c.muted }]}>{s.label}</Text>
        </View>)}
      </View>
    </Card>
    </>,
    yourFrench: () => <>
    {open.has('yourFrench') ? <>
      {heading(yourFrench.heading)}
      <Card>
        {yourFrench.forward ? <Text style={[t.body(14), { color: c.muted }]}>{yourFrench.forward}</Text> : null}
        {yourFrench.open.includes('phrases') && yourFrench.phrases ? <View style={{ gap: 6 }}>
          {[yourFrench.phrases.usedLine, yourFrench.phrases.heldLine].filter((l): l is string => l !== null).map((l) => <Text key={l} style={[t.bold(15), { color: c.ink }]}>{l}</Text>)}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {yourFrench.phrases.chips.map((p) => <Chip key={p.front} label={p.front} lang="fr" onPress={() => a.go(yourFrench.phrases!.route)} />)}
          </View>
          {yourFrench.phrases.moreLine ? <LinkButton label={yourFrench.phrases.moreLine} onPress={() => a.go(yourFrench.phrases!.route)} /> : null}
        </View> : null}
        {yourFrench.open.includes('sounds') && yourFrench.sounds?.line ? <ListRow first title={segmentsText(yourFrench.sounds.line)} onPress={() => a.go(yourFrench.sounds!.route)} /> : null}
        {yourFrench.open.includes('scenes') && yourFrench.scenes ? <ListRow title={yourFrench.scenes.line} detail={yourFrench.scenes.titles.join(', ')} onPress={() => a.go(yourFrench.scenes!.route)} /> : null}
      </Card>
    </> : null}

    </>,
    progress: () => <>
    {open.has('progress') && progress ? <>
      {heading(progress.heading)}
      <Card list>{progress.rows.map((row, n) => <View key={row.key}>
        <ListRow first={n === 0} title={row.label} detail={row.lines.join(' ')} onPress={row.route ? () => a.go(row.route!) : undefined} />
        {row.chips.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 10 }}>{row.chips.map((f) => <Chip key={f} label={f} lang="fr" />)}</View> : null}
      </View>)}</Card>
    </> : null}

    </>,
    stages: () => <>
    <>
    {heading(STAGE_HEADING)}
    <Card>
      <Text style={[t.body(13), { color: c.muted }]}>{STAGE_INTRO}</Text>
      <View accessible accessibilityLabel={stages.hereLine} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {stages.steps.map((s) => <Text key={s.label} style={[s.state === 'here' ? t.bold(12) : t.body(12), { color: s.state === 'ahead' ? c.muted : c.ink }]}>{s.label}</Text>)}
      </View>
      {stages.moveUp ? <Text style={[t.body(13), { color: c.ink }]}>{stages.moveUp}</Text> : null}
      {stages.skippedLine ? <Text style={[t.body(13), { color: c.muted }]}>{stages.skippedLine}</Text> : null}
    </Card>

    </>
    </>,
    locked: () => <>
    {screen.locked.map((g) => <Card key={g.plan} label={`${g.title}. ${g.lines.join('. ')}`} onPress={() => a.openLock(g.feature)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={[t.caps(), { color: c.muted }]}>{g.title}</Text>
        <Pill tone="lock" label={g.plan} />
      </View>
      {g.lines.map((line) => <View key={line} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        <View aria-hidden><OkMark size={16} /></View>
        <Text style={[t.body(14), { color: c.ink, flex: 1 }]}>{line}</Text>
      </View>)}
    </Card>)}

    </>,
    canDo: () => <>
    {open.has('canDo') ? <>
      {heading(CAN_DO_HEADING)}
      {canDoGroups(canDo.rows, data.placeOf).map((g) => <View key={g.heading} style={{ gap: 6 }}>
        <Text accessibilityRole="header" style={[t.caps(), { color: c.muted }]}>{g.heading}</Text>
        <Card list>{g.rows.map((row, n) => <ListRow key={row.missionId} first={n === 0} title={row.title} detail={segmentsText(row.line)}
          leading={<View aria-hidden><OkMark size={20} off={row.mark !== 'earned'} /></View>} />)}</Card>
      </View>)}
    </> : null}
    </>,
    thenNow: () => <>
    {open.has('thenNow') && thenNow ? <>
      {heading(THEN_NOW_HEADING, { label: SEE_ALL, onPress: () => a.go(thenNow.route) })}
      <Card label={`${THEN_NOW_HEADING}, ${thenNow.scene}. ${thenNow.first.label}, ${thenNow.first.help}.${thenNow.best ? ` ${thenNow.best.label}, ${thenNow.best.help}.` : ''}`} onPress={() => a.go(thenNow.route)}>
        <Text accessibilityLanguage="fr-FR" style={[t.bold(16), { color: c.ink }]}>{thenNow.scene}</Text>
        <Text style={[t.body(13), { color: c.muted }]}>{THEN_NOW_SUBTITLE}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[thenNow.first, thenNow.best].map((cell, n) => cell ? <View key={n} style={{ flex: 1, backgroundColor: c.quiet, borderRadius: lookRadii.tile, padding: 10 }}>
            <Text style={[t.body(12), { color: c.ink }]}>{cell.label}</Text><Text style={[t.bold(13), { color: c.ink }]}>{cell.help}</Text>
          </View> : thenNow.hint ? <View key={n} style={{ flex: 1, borderRadius: lookRadii.tile, padding: 10, borderWidth: 2, borderStyle: 'dashed', borderColor: c.quiet }}>
            <Text style={[t.body(12), { color: c.muted }]}>{thenNow.hint}</Text>
          </View> : null)}
        </View>
      </Card>
    </> : null}

    </>,
    sounds: () => <>
    {open.has('sounds') && sounds ? <>
      {heading(SOUNDS_HEADING)}
      <Card list>{sounds.rows.map((row, n) => <ListRow key={row.key} first={n === 0} title={row.example ? `As in “${row.example}”` : row.line} detail={row.example ? row.line : undefined}
        value={row.ipa ?? undefined} trailing={n === sounds.rows.length - 1 ? <LinkButton label={PRACTISE} onPress={() => a.go(sounds.practise)} /> : undefined} />)}</Card>
    </> : null}

    </>,
    week: () => <>
    {open.has('week') && week ? <>
      {heading(WEEK_HEADING)}
      <Card list>{week.rows.map((row, n) => <ListRow key={row.key} first={n === 0} title={row.label} detail={row.line} onPress={row.route ? () => a.go(row.route!) : a.openWeek} />)}</Card>
    </> : null}

    </>,
    help: () => null,
  };
  return <Page header={header}>
    {screen.order.map((k) => <Fragment key={k}>{slot[k]()}</Fragment>)}

    <View style={{ flexDirection: 'row', gap: 10 }}>
      {data.tiles.map((tile) => <View key={tile.key} style={{ flex: 1 }}>
        <Tile column tone={tile.key === 'badges' ? 'sun' : 'quiet'} title={tile.title} detail={tile.line}
          icon={<View aria-hidden>{tile.key === 'badges' ? <FlameMark size={28} /> : <SavedMark size={28} />}</View>}
          onPress={() => ('sheet' in tile.route ? a.openBadges() : a.go(tile.route))} />
      </View>)}
    </View>

    {data.rows.length > 0 || data.hasWeek ? <Card list>
      {data.hasWeek ? <ListRow first title="Your week in French" detail="A few moments from the last seven days" onPress={a.openWeek} /> : null}
      {data.rows.map((row, n) => <ListRow key={row.id} first={!data.hasWeek && n === 0} title={row.title} detail={row.detail} onPress={() => a.openLedger(row)} />)}
    </Card> : null}

    {screen.endCloud ? <View aria-hidden style={{ alignItems: 'center', paddingVertical: 12 }}>
      <CloudSlot mood={screen.endCloud.mood} pose={screen.endCloud.pose} size={110} ground="ground" />
    </View> : null}

    {sheet ? <Sheet open={data.badges} onClose={a.closeBadges} title="Badges">
      <BadgesSheetBody weekLine={data.weekLine} />
    </Sheet> : null}
  </Page>;
}
