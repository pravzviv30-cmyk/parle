/**
 * Today in the new look (stage 6 S3, Today.dc.html and the Today row of the
 * hero boards). The container reads through `tabs/useTodayLookData.ts` (the
 * old tab's reads, unchanged); `todayModel.ts` decides the state; `TodayBody`
 * draws it with the parts: the greeting, the lead, the week in one line,
 * "After this" and Today's three.
 */
import { lookRadii } from '../tokens.ts';
import { useState, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { HomeArrival } from '../../onboarding/HomeArrival.tsx';
import { StarterContinuation } from '../../onboarding/StarterContinuation.tsx';
import { useTodayLookData } from '../../tabs/useTodayLookData.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { cloudGroundAllowed } from '../cloud/cloudModel.ts';
import { LinkButton, QuietButton, IconButton } from '../parts/Buttons.tsx';
import { Card, LeadCard } from '../parts/Card.tsx';
import { Chip, Pill } from '../parts/Chip.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { todayScreen, type TodayAction, type TodayButton, type TodayScreen } from './todayModel.ts';

export function TodayView() {
  const { input, greeting, initial, starter, run, arrival, starterDoors: doors } = useTodayLookData();
  // HomeTab's rule: the arrival waits while the learner is already touching the page.
  const [interacted, setInteracted] = useState(false);
  return <View style={{ flex: 1 }} onTouchStart={() => setInteracted(true)}
    {...(Platform.OS === 'web' ? { onPointerDownCapture: () => setInteracted(true), onKeyDownCapture: () => setInteracted(true) } : {})}>
    <HomeArrival tutorName={arrival.tutorName} ready={!interacted && arrival.ready} />
    <TodayBody screen={todayScreen(input)} greeting={greeting} initial={initial} onAction={run}
      onProfile={() => run('profile')}
      starter={starter !== null ? <StarterContinuation initial={starter} bare onTutor={doors.tutor} onPlans={doors.plans} /> : null} />
  </View>;
}

export function TodayBody({ screen, greeting, initial, starter = null, onAction, onProfile }: {
  screen: TodayScreen; greeting: string; initial: string; starter?: ReactNode;
  onAction: (action: TodayAction) => void; onProfile: () => void;
}) {
  const { mode, room, colours: c } = useLook();
  const t = lookText();
  const { lead, cloud } = screen;
  const button = (b: TodayButton | null, kind: 'quiet' | 'link', onLead = false) => b === null ? null
    : kind === 'quiet' ? <QuietButton label={b.label} onLead={onLead} onPress={() => onAction(b.action)} /> : <LinkButton label={b.label} onLead={onLead} onPress={() => onAction(b.action)} />;
  const words = (onLead: boolean) => {
    const ink = onLead ? c.inkOnAccent : c.ink;
    return <>
      {lead.label ? <Text style={[t.caps(), { color: ink, alignSelf: onLead ? 'flex-start' : 'center' }]}>{lead.label}</Text> : null}
      {cloud ? <View aria-hidden><CloudSlot mood={cloud.mood} pose={cloud.pose} size={onLead ? 150 : 120} ground={onLead ? 'sun' : 'surface'} /></View> : null}
      {lead.title ? <Text accessibilityRole="header" accessibilityLanguage={lead.titleLang === 'fr' ? 'fr-FR' : undefined}
        style={[t.display(onLead ? 32 : 22), { color: ink, textAlign: 'center' }]}>{lead.title}</Text> : null}
      {lead.when ? <View style={{ alignSelf: 'center' }}><Pill label={lead.when} /></View> : null}
      {lead.lines.map((line, n) => <Text key={n} accessibilityLiveRegion={n === 0 ? 'polite' : undefined}
        style={[n === 0 ? t.body(15) : t.body(13), { color: n === 0 ? ink : onLead ? ink : c.muted, textAlign: 'center' }]}>{line}</Text>)}
      {lead.closing ? <Text style={[t.bold(18), { color: ink, textAlign: 'center' }]}>{lead.closing}</Text> : null}
    </>;
  };

  let leadNode: ReactNode;
  if (lead.kind === 'blocks') {
    leadNode = <View accessibilityLabel="Loading" accessible style={{ gap: 12 }}>
      <Skeleton height={360} /><Skeleton height={56} />
    </View>;
  } else if (lead.kind === 'starter') leadNode = starter;
  else if (lead.kind === 'lead') {
    leadNode = <LeadCard after={button(lead.link, 'link', true)}>{words(true)}{button(lead.quiet, 'quiet', true)}</LeadCard>;
  } else {
    leadNode = <Card><View style={{ alignItems: 'center', gap: 8 }}>{words(false)}</View></Card>;
  }

  const secondary = lead.kind === 'card' ? (button(lead.quiet, 'quiet') ?? button(lead.link, 'link')) : undefined;
  const week = screen.week;
  return <Page
    header={<ScreenHeader title={greeting} trailing={<IconButton label="Profile" onPress={onProfile}
      icon={initial ? <Text aria-hidden style={[t.bold(16), { color: c.ink }]}>{initial}</Text> : <View aria-hidden style={{ width: 6, height: 6, borderRadius: lookRadii.pill, backgroundColor: c.ink }} />} />} />}
    primary={screen.primary ? { label: screen.primary.label, onPress: () => onAction(screen.primary!.action) } : undefined}
    primaryIn={screen.primaryIn}
    secondary={secondary ?? undefined}>
    {leadNode}
    {week ? <Card label={[week.left, week.right].filter(Boolean).join(', ')} onPress={() => onAction('streak')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View aria-hidden style={{ flexDirection: 'row', gap: 4, flex: 1 }}>
          {week.days.map((d, n) => <View key={n} style={{ width: 22, height: 22, borderRadius: lookRadii.pill, alignItems: 'center', justifyContent: 'center',
            backgroundColor: d.on ? c.ink : d.today ? c.sun : c.line }}>
            <Text style={[t.bold(10), { color: d.on ? c.surface : d.today ? c.inkOnAccent : c.ink }]}>{d.letter}</Text>
          </View>)}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[t.bold(12), { color: c.ink }]}>{week.left}</Text>
          {week.right ? <Text style={[t.body(12), { color: c.muted }]}>{week.right}</Text> : null}
        </View>
      </View>
    </Card> : null}
    {screen.after ? <Card sun label={`${screen.after.label}, ${screen.after.title}`} onPress={() => onAction(screen.after!.action)}>
      <Text style={[t.caps(), { color: c.inkOnAccent }]}>{screen.after.label}</Text>
      <Text style={[t.display(20), { color: c.inkOnAccent }]}>{screen.after.title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {screen.after.chips.map((chip) => <Chip key={chip} label={chip} lang="fr" onSun />)}
      </View>
    </Card> : null}
    {screen.three ? <View>
      {screen.threeCloud && cloudGroundAllowed(mode, room, 'ground') ? <View aria-hidden style={{ alignItems: 'center', marginBottom: -8 }}>
        <CloudSlot mood={screen.threeCloud.mood} pose={screen.threeCloud.pose} size={64} ground="ground" host="peek" />
      </View> : null}
      <Card list>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 }}>
          <Text accessibilityRole="header" style={[t.bold(16), { color: c.ink }]}>{screen.three.title}</Text>
          <Text style={[t.body(13), { color: c.muted }]}>{screen.three.count}</Text>
        </View>
        {screen.three.rows.map((row) => <ListRow key={row.id} title={row.title} trailing={<Pill label={row.trailing} tone={row.complete ? 'sun' : 'surface'} />} />)}
      </Card>
    </View> : null}
  </Page>;
}
