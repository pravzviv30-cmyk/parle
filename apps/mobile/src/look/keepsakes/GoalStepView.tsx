/**
 * Goal step in the new look (stage 6 S6, batch 6b). The container is
 * `goals/useGoalStepLookData.ts`; `goalStepModel.ts` decides the state,
 * Cloud, the filled button and how much of the card shows. Words are
 * `goals/copy.ts`'s. Layout only.
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { NEEDS_CONNECTION_AND_MINUTES } from '../../copy/access.ts';
import { ListeningPreview } from '../../missions/ListeningPreview.tsx';
import { GOAL_GONE, GOAL_GONE_OPEN, GOAL_LABEL, GOAL_NEXT_LABEL, GOAL_PRACTICE_LINE, GOAL_RETRY, GOAL_START, GOAL_TRAIL_EMPTY, GOAL_TRAIL_LABEL, GOAL_UNREAD, USED_OUTSIDE_CONTROL, USED_OUTSIDE_REFUSED, USED_OUTSIDE_SAID, rehearsedOn } from '../../goals/copy.ts';
import { useGoalStepLookData, type GoalStepLookData } from '../../goals/useGoalStepLookData.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { Card } from '../parts/Card.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { GOAL_LOOK_COPY, goalStepScreen } from './goalStepModel.ts';

export function GoalStepView() {
  const data = useGoalStepLookData();
  return <GoalStepBody data={data} example={data.suggestion ? <ListeningPreview selection={{ kind: 'mission', mission: data.suggestion.mission }} showContext ground="sun" /> : null} />;
}

/** `example` is the authored listening preview (the tutor's lines, never the learner's voice); previews pass a stand-in. */
export function GoalStepBody({ data, example }: { data: GoalStepLookData; example: ReactNode }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const a = data.actions;
  const s = goalStepScreen({ goal: data.goal !== null, suggestion: data.suggestion !== null, read: data.read, trail: data.trail.length });
  const header = <ScreenHeader title={data.goal ?? GOAL_LABEL} onBack={a.back} />;

  if (s.state === 'gone') {
    return <Page header={header} primary={{ label: GOAL_GONE_OPEN, onPress: a.openMemory }}><Note>{GOAL_GONE}</Note></Page>;
  }
  const primary = s.primary === 'start' ? { label: GOAL_START, onPress: a.start } : s.primary === 'retry' ? { label: GOAL_RETRY, onPress: a.retry } : undefined;
  const secondary = s.primary === 'retry' && data.suggestion ? <QuietButton label={GOAL_START} onPress={a.start} /> : undefined;
  return <Page header={header} primary={primary} secondary={secondary}>
    {s.card !== 'none' && data.suggestion ? <Card sun>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[t.caps(), { color: c.inkOnAccent }]}>{GOAL_NEXT_LABEL}</Text>
          <Text style={[t.bold(17), { color: c.inkOnAccent }]}>{data.suggestion.line}</Text>
        </View>
        {s.cloud && s.card === 'full' ? <View aria-hidden><CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} size={72} ground="sun" /></View> : null}
      </View>
      {s.card === 'full' ? <>
        <Text style={[t.body(13), { color: c.inkOnAccent }]}>{GOAL_LOOK_COPY.fine}</Text>
        {example}
        <Text style={[t.body(13), { color: c.inkOnAccent }]}>{NEEDS_CONNECTION_AND_MINUTES}</Text>
      </> : null}
    </Card> : null}

    <Text accessibilityRole="header" style={[t.bold(17), { color: c.ink, marginTop: 8 }]}>{GOAL_TRAIL_LABEL}</Text>
    <Text style={[t.body(14), { color: c.muted }]}>{GOAL_LOOK_COPY.memory}</Text>
    <LinkButton label={GOAL_LOOK_COPY.edit} onPress={a.openMemory} />

    {s.trail === 'blocks' ? <View accessible accessibilityLabel="Loading" style={{ gap: 12 }}><Skeleton height={60} /><Skeleton height={60} /></View> : null}
    {s.trail === 'unread' ? <>
      {s.cloud ? <View aria-hidden style={{ alignItems: 'center' }}><CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} size={100} ground="ground" /></View> : null}
      <Note bad>{GOAL_UNREAD}</Note>
    </> : null}
    {s.trail === 'empty' ? <Text style={[t.body(14), { color: c.muted }]}>{GOAL_TRAIL_EMPTY}</Text> : null}
    {s.trail === 'rows' ? data.trail.map((row) => {
      const practice = row.practice !== null ? GOAL_PRACTICE_LINE[row.practice] : null;
      return <Card key={row.stepId} list>
        <ListRow first title={row.pack.title.en} detail={[rehearsedOn(row.at), practice].filter(Boolean).join(' ')} onPress={() => a.openConversation(row.pack.id)} />
        {row.usedOutside ? <Text style={[t.body(14), { color: c.ink, paddingBottom: 12 }]}>{USED_OUTSIDE_SAID}</Text>
          : <LinkButton label={USED_OUTSIDE_CONTROL} disabled={data.reporting !== null} onPress={() => a.report(row)} />}
        {data.refused === row.stepId ? <Text style={[t.body(14), { color: c.muted, paddingBottom: 12 }]}>{USED_OUTSIDE_REFUSED}</Text> : null}
      </Card>;
    }) : null}
  </Page>;
}
