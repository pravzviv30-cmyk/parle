/**
 * Your week in the new look (stage 6 S6, batch 6b). The container is
 * `progress/useWeekLookData.ts`; `weekModel.ts` decides the state, Cloud and
 * which button is filled. Never a comparison with last week. Layout only.
 */
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { useWeekLookData, type WeekLookData } from '../../progress/useWeekLookData.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { QuietButton } from '../parts/Buttons.tsx';
import { Card } from '../parts/Card.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { WEEK_COPY as W, weekScreen, type WeekAction } from './weekModel.ts';

export function WeekView() {
  return <WeekBody data={useWeekLookData()} />;
}

export function WeekBody({ data }: { data: WeekLookData }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const s = weekScreen({ read: data.read, story: data.story, page: data.page });
  const a = data.actions;
  const press: Record<WeekAction, () => void> = { retry: a.retry, choose: a.choose, next: () => a.setPage(1), done: a.back, previous: () => a.setPage(0) };
  const header = <ScreenHeader title={W.title} onBack={a.back} />;
  const primary = s.primary ? { label: W[s.primary], onPress: press[s.primary] } : undefined;
  const secondary = s.quiet.length > 0 ? <>{s.quiet.map((k) => <QuietButton key={k} label={W[k]} onPress={press[k]} />)}</> : undefined;
  const cloud = s.cloud ? <View aria-hidden style={{ alignItems: 'center' }}><CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} size={120} ground="ground" /></View> : null;

  if (s.state === 'loading') {
    return <Page header={header}><View accessible accessibilityLabel="Loading" style={{ gap: 12 }}><Skeleton height={200} /><Skeleton height={80} /></View></Page>;
  }
  if (s.state === 'failed') return <Page header={header} primary={primary}><Note bad>{W.unread}</Note></Page>;
  if (s.state === 'nothing') {
    return <Page header={header} primary={primary}>{cloud}<Text style={[t.body(15), { color: c.ink, textAlign: 'center' }]}>{W.nothing}</Text></Page>;
  }
  return <Page header={header} primary={primary} secondary={secondary}>
    {cloud}
    <Card sun>
      {s.state === 'first' ? <>
        <Text style={[t.caps(), { color: c.inkOnAccent }]}>{W.eyebrow}</Text>
        {data.sentences[0] ? <Text accessibilityRole="header" style={[t.display(24), { color: c.inkOnAccent }]}>{data.sentences[0]}</Text> : null}
        {data.sentences.slice(1).map((line) => <Text key={line} style={[t.body(15), { color: c.inkOnAccent }]}>{line}</Text>)}
      </> : <Text accessibilityRole="header" style={[t.display(22), { color: c.inkOnAccent }]}>{data.next ?? W.nextFallback}</Text>}
    </Card>
  </Page>;
}
