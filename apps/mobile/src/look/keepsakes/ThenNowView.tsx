/**
 * Then and now in the new look (stage 6 S6, batch 6b). The container is
 * `journey/useThenNowLookData.ts`; the rows, help words and lock are
 * `journey/thenNowView.ts`'s; `thenNowModel.ts` decides the state. Words only:
 * the learner's own voice is not stored, so nothing here plays or records.
 */
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { segmentsText, JOURNEY_TEASERS } from '../../journey/journeyView.ts';
import { LEGEND, LEGEND_LABEL, THEN_NOW_FOOTER, THEN_NOW_INTRO, THEN_NOW_TITLE, TRY_IT_AGAIN } from '../../journey/thenNowView.ts';
import { useThenNowLookData, type ThenNowLookData } from '../../journey/useThenNowLookData.ts';
import { JOURNEY_LOOK_COPY } from '../journey/journeyModel.ts';
import { OkMark } from '../marks/Marks.tsx';
import { LinkButton } from '../parts/Buttons.tsx';
import { Card } from '../parts/Card.tsx';
import { Pill } from '../parts/Chip.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { lookRadii } from '../tokens.ts';
import { THEN_NOW_LOOK_COPY as W, thenNowScreen } from './thenNowModel.ts';

export function ThenNowView() {
  return <ThenNowBody data={useThenNowLookData()} />;
}

export function ThenNowBody({ data }: { data: ThenNowLookData }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const a = data.actions;
  const s = thenNowScreen({ read: data.read, locked: data.locked });
  const header = <ScreenHeader title={THEN_NOW_TITLE} onBack={a.back} />;

  if (s.state === 'loading') {
    return <Page header={header}><View accessible accessibilityLabel="Loading" style={{ gap: 12 }}><Skeleton height={60} /><Skeleton height={140} /><Skeleton height={140} /></View></Page>;
  }
  if (s.state === 'failed') return <Page header={header} primary={{ label: W.retry, onPress: a.retry }}><Note bad>{W.unread}</Note></Page>;

  const intro = <Text style={[t.body(15), { color: c.muted }]}>{THEN_NOW_INTRO}</Text>;
  if (s.state === 'locked') {
    const title = JOURNEY_LOOK_COPY.withPlan(data.plan);
    return <Page header={header}>
      {intro}
      <Card quiet label={`${title}. ${JOURNEY_TEASERS.thenNow}`} onPress={a.openLock}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[t.caps(), { color: c.muted }]}>{title}</Text>
          <Pill tone="lock" label={data.plan} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <View aria-hidden><OkMark size={16} /></View>
          <Text style={[t.body(14), { color: c.ink, flex: 1 }]}>{JOURNEY_TEASERS.thenNow}</Text>
        </View>
      </Card>
    </Page>;
  }

  const cell = (label: string, help: string) => <View style={{ flex: 1, backgroundColor: c.quiet, borderRadius: lookRadii.tile, padding: 10 }}>
    <Text style={[t.body(12), { color: c.ink }]}>{label}</Text><Text style={[t.bold(13), { color: c.ink }]}>{help}</Text>
  </View>;
  return <Page header={header}>
    {intro}
    <View accessible accessibilityLabel={`${LEGEND_LABEL}: ${LEGEND.join(', ')}`} style={{ gap: 4 }}>
      <Text style={[t.caps(), { color: c.muted }]}>{LEGEND_LABEL}</Text>
      <Text style={[t.body(13), { color: c.ink }]}>{LEGEND.join(' · ')}</Text>
    </View>
    {data.rows.map((row) => <Card key={row.missionId}>
      <View accessible accessibilityLabel={row.accessibilityLabel} style={{ gap: 2 }}>
        <Text accessibilityLanguage="fr-FR" style={[t.bold(16), { color: c.ink }]}>{row.scene}</Text>
        <Text style={[t.body(13), { color: c.muted }]}>{row.status}</Text>
      </View>
      {row.note !== null ? <Text aria-hidden style={[t.body(13), { color: c.ink }]}>{segmentsText(row.note)}</Text> : null}
      {row.first !== null ? <View aria-hidden style={{ flexDirection: 'row', gap: 8 }}>
        {cell(row.first.label, row.first.help)}
        {row.best !== null ? cell(row.best.label, row.best.help) : row.hint !== null ? <View style={{ flex: 1, borderRadius: lookRadii.tile, padding: 10, borderWidth: 2, borderStyle: 'dashed', borderColor: c.quiet }}>
          <Text style={[t.body(12), { color: c.muted }]}>{row.hint}</Text>
        </View> : null}
      </View> : null}
      {row.route !== null && row.best === null ? <LinkButton label={TRY_IT_AGAIN} onPress={() => a.openScene(row.missionId)} /> : null}
    </Card>)}
    <Text style={[t.body(13), { color: c.muted }]}>{THEN_NOW_FOOTER}</Text>
  </Page>;
}
