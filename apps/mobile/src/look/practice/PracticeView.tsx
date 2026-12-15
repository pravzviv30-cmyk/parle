/**
 * Practice in the new look (stage 6, S3; board Tabs, the Practice cells).
 * PracticeView reads what the old tab reads (tabs/usePracticeLookData.ts) and
 * hands practiceModel.ts's state to PracticeBody, which only draws it.
 */
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { usePracticeLookData } from '../../tabs/usePracticeLookData.ts';
import { MouthGuide } from '../../practice/MouthGuide.tsx';
import { SOUND_LEAD, type SoundLead } from '../../practice/soundLead.ts';
import type { ExploreTopic } from '../../main/exploreCatalogue.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import type { CloudGround } from '../cloud/cloudModel.ts';
import { SavedMark } from '../marks/Marks.tsx';
import { IconButton, LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { Card, LeadCard } from '../parts/Card.tsx';
import { Chip, Pill } from '../parts/Chip.tsx';
import { Field } from '../parts/Field.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { practiceLook, type PracticeLook, type PracticeTap, type Row } from './practiceModel.ts';
import { PRACTICE_TITLE } from '../../practice/copy.ts';

export type PracticeActions = {
  tap: (tap: PracticeTap) => void;
  primary: () => void;
  retry: () => void; older: () => void; newest: () => void;
  setTopic: (topic: ExploreTopic | null) => void; setQuery: (query: string) => void;
  hear: (asset: number) => void; soundCheck: (missionId: string) => void; profile: () => void;
};
export type PracticeExtras = { checking: boolean; loading: boolean; playing: number | null; query: string; initial: string | null };

export function PracticeView() {
  const d = usePracticeLookData();
  const state = practiceLook(d);
  const a = d.actions;
  const actions: PracticeActions = {
    tap: (t) => {
      if (t.kind === 'go') a.go(t.route);
      else if (t.kind === 'through') a.through(t.feature, t.route);
      else if (t.kind === 'shadow') a.shadow(t.id);
      else a.conversations();
    },
    primary: () => {
      const p = state.primary;
      if (p === null) return;
      if (p.kind === 'start') a.startFirst();
      else if (p.kind === 'retryRead') a.retry();
      else if (p.route) a.go(p.route);
    },
    retry: a.retry, older: a.older, newest: a.newest, setTopic: a.setTopic, setQuery: a.setQuery,
    hear: a.hear, soundCheck: a.soundCheck, profile: a.profile,
  };
  return <PracticeBody state={state} extras={{ checking: d.checking, loading: d.loading, playing: d.playing, query: d.query, initial: d.initial }} actions={actions} />;
}

export function PracticeBody({ state, extras, actions }: { state: PracticeLook; extras: PracticeExtras; actions: PracticeActions }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const leadGround: CloudGround = theme === 'corail' ? 'action' : 'sun';
  const s = state.screen;
  const primary = state.primary === null ? undefined : {
    label: state.primary.label, onPress: actions.primary,
    waiting: state.primary.kind === 'start' && extras.checking, waitingLabel: state.primary.waitingLabel,
  };
  const header = <View>
    <ScreenHeader title={PRACTICE_TITLE} trailing={<IconButton label="Open profile and settings" onPress={actions.profile}
      icon={<Text aria-hidden style={[t.bold(16), { color: c.ink }]}>{extras.initial ?? ''}</Text>} />} />
    <Text style={[t.body(15), { color: c.muted }]}>{state.subtitle}</Text>
  </View>;
  const row = (r: Row, first: boolean, leading?: ReactNode) => <ListRow key={r.key} first={first} title={r.title} detail={r.detail}
    leading={leading} lock={r.lock ?? undefined} onPress={() => actions.tap(r.tap)} />;
  const saved = <View aria-hidden><SavedMark size={24} /></View>;

  return <Page header={header} primary={primary} primaryIn={state.primaryIn}>
    {state.notice ? <View style={{ gap: 4 }}>
      <Note bad={state.notice.title !== null}>{[state.notice.title, state.notice.body].filter(Boolean).join(' ')}</Note>
      <QuietButton label={state.notice.action} disabled={extras.loading} onPress={actions.retry} />
    </View> : null}

    {s.kind === 'loading' ? <View accessibilityLabel="Loading your practice" style={{ gap: 16 }}>
      <Skeleton height={240} /><Skeleton height={320} />
    </View> : null}

    {s.kind === 'unread' ? <Card>
      <CloudSlot mood="oops" size={96} ground="surface" />
      <Text style={[t.display(22), { color: c.ink }]}>{s.title}</Text>
      <Text style={[t.body(15), { color: c.muted }]}>{s.body}</Text>
    </Card> : null}

    {s.kind === 'new' ? <>
      <LeadCard>
        <CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} item={s.cloud.item} size={160} ground={leadGround} />
        <Text style={[t.display(24), { color: c.inkOnAccent, textAlign: 'center' }]}>{s.title}</Text>
        <Text style={[t.body(15), { color: c.inkOnAccent, textAlign: 'center' }]}>{s.body}</Text>
        {s.refused ? <Text accessibilityLiveRegion="polite" style={[t.bold(14), { color: c.inkOnAccent, textAlign: 'center' }]}>{s.refused.body}</Text> : null}
      </LeadCard>
      <Card list>
        {s.refused?.offline ? row(s.refused.offline, true) : null}
        {row(s.saved, !s.refused?.offline, saved)}
      </Card>
    </> : null}

    {s.kind === 'library' ? <>
      {s.search ? <View style={{ gap: 10 }}>
        <Field label={s.search.placeholder} value={extras.query} onChangeText={actions.setQuery} />
        {s.search.chips.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {s.search.chips.map((chip) => <Chip key={chip.label} label={chip.label} on={chip.key === s.search!.chosen} onPress={() => actions.setTopic(chip.key)} />)}
        </View> : null}
      </View> : null}

      {s.lead ? <LeadCard>
        <Text style={[t.caps(), { color: c.inkOnAccent }]}>{s.lead.eyebrow}</Text>
        <CloudSlot mood={s.lead.cloud.mood} pose={s.lead.cloud.pose} size={150} ground={leadGround} />
        <Text style={[t.display(24), { color: c.inkOnAccent, textAlign: 'center' }]}>{s.lead.line}</Text>
      </LeadCard> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text accessibilityRole="header" style={[t.display(20), { color: c.ink }]}>{s.heading}</Text>
        {s.week ? <Pill label={s.week} tone="surface" /> : null}
      </View>
      {s.olderNote ? <Text style={[t.body(13), { color: c.muted }]}>{s.olderNote}</Text> : null}
      {s.none ? <Text style={[t.body(15), { color: c.muted }]}>{s.none}</Text> : null}

      {s.newest ? <>
        <Card>
          <Text style={[t.display(22), { color: c.ink }]}>{s.newest.title}</Text>
          <Text style={[t.body(14), { color: c.muted }]}>{s.newest.meta}</Text>
          {s.newest.state ? <Text style={[t.body(14), { color: c.ink }]}>{s.newest.state}</Text> : null}
          {s.newest.revisited.map((line) => <Text key={line} style={[t.body(14), { color: c.ink }]}>{line}</Text>)}
          {s.newest.chips.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {s.newest.chips.map((fr) => <Chip key={fr} label={fr} lang="fr" sun />)}
            {s.newest.more ? <Chip label={s.newest.more} /> : null}
          </View> : null}
          {s.newest.steps.length > 0 ? <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <Text accessibilityLabel={[s.newest.stepsLabel, s.newest.stepsLock?.said].filter(Boolean).join('. ')} style={[t.caps(), { color: c.ink, flex: 1 }]}>{s.newest.stepsLabel}</Text>
              {s.newest.stepsLock ? <Pill tone="lock" label={s.newest.stepsLock.label} /> : null}
            </View>
            {s.newest.steps.map((step, n) => <ListRow key={step.key} first={n === 0} title={step.title} detail={step.detail}
              leading={<Text aria-hidden style={[t.bold(16), { color: c.ink, width: 24, textAlign: 'center' }]}>{n + 1}</Text>}
              onPress={() => actions.tap(step.tap)} />)}
          </> : null}
        </Card>
        {s.newest.rows.length > 0 ? <Card list>{s.newest.rows.map((r, n) => row(r, n === 0))}</Card> : null}
      </> : null}

      {s.older.length > 0 ? <Card list>{s.older.map((r, n) => <ListRow key={r.key} first={n === 0} title={r.title} detail={r.detail}
        value={r.tap ? r.action : undefined} lock={r.lock ?? undefined} onPress={r.tap ? () => actions.tap(r.tap!) : undefined} />)}</Card> : null}
      {s.closerLook ? <LinkButton label={s.closerLook} onPress={() => actions.tap({ kind: 'conversations' })} /> : null}
      {s.olderLink ? <LinkButton label={extras.loading ? 'Loading…' : s.olderLink} disabled={extras.loading} onPress={actions.older} /> : null}
      {s.newestLink ? <LinkButton label={s.newestLink} disabled={extras.loading} onPress={actions.newest} /> : null}

      {s.pattern ? <View>
        <View style={{ alignSelf: 'flex-end', marginRight: 22, marginBottom: -36, zIndex: 1 }}>
          <CloudSlot mood={s.pattern.cloud.mood} pose={s.pattern.cloud.pose} host="perch" size={96} ground="sun" />
        </View>
        <Card sun label={s.pattern.cardTap ? [`${s.pattern.eyebrow}, ${s.pattern.title}, ${s.pattern.hint}`, s.pattern.lock?.said].filter(Boolean).join('. ') : undefined}
          onPress={s.pattern.cardTap ? () => actions.tap(s.pattern!.cardTap!) : undefined}>
          <Text style={[t.caps(), { color: c.inkOnAccent }]}>{s.pattern.eyebrow}</Text>
          <Text style={[t.display(22), { color: c.inkOnAccent }]}>{s.pattern.title}</Text>
          {s.pattern.lock ? <Pill tone="surface" label={s.pattern.lock.label} /> : null}
          <Text style={[t.body(15), { color: c.inkOnAccent }]}>{s.pattern.hint}</Text>
          {s.pattern.practise && s.pattern.practiseTap ? <QuietButton label={s.pattern.practise} onPress={() => actions.tap(s.pattern!.practiseTap!)} /> : null}
          {s.pattern.note ? <Text style={[t.body(13), { color: c.inkOnAccent }]}>{s.pattern.note}</Text> : null}
        </Card>
      </View> : null}

      {s.list.length > 0 ? <Card list>{s.list.map((r, n) => row(r, n === 0, r.key === 'phrases' ? saved : undefined))}</Card> : null}

      {s.tune ? <TuneSound lead={s.tune.lead} sun={s.tune.sun} playing={extras.playing} onHear={actions.hear} onCheck={actions.soundCheck} /> : null}
    </> : null}
  </Page>;
}

/** The old TuneSoundCard's words and doors, drawn with the parts. It never assesses pronunciation. */
function TuneSound({ lead, sun, playing, onHear, onCheck }: { lead: SoundLead; sun: boolean; playing: number | null; onHear: (asset: number) => void; onCheck: (missionId: string) => void }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const [details, setDetails] = useState(false);
  const ink = sun ? c.inkOnAccent : c.ink;
  const sub = sun ? c.inkOnAccent : c.muted;
  const { measured, native } = lead;
  return <Card sun={sun}>
    <Text style={[t.caps(), { color: ink }]}>{measured === null ? SOUND_LEAD.starterLabel : SOUND_LEAD.measuredLabel}</Text>
    <Text accessibilityLanguage="fr-FR" style={[t.display(24), { color: ink }]}>{lead.example}</Text>
    <Text style={[t.body(15), { color: ink }]}>{lead.cue}</Text>
    {lead.source !== null ? <Text style={[t.body(13), { color: sub }]}>{lead.source}</Text> : null}
    <Text style={[t.body(13), { color: sub }]}>{measured === null ? SOUND_LEAD.unassessed : SOUND_LEAD.measuredScope}</Text>
    {measured !== null ? <>
      <Text style={[t.body(14), { color: ink }]}>{measured.line}</Text>
      <QuietButton onQuiet={!sun} label={SOUND_LEAD.check} onPress={() => onCheck(measured.missionId)} />
    </> : null}
    {native !== null ? <>
      <Text accessibilityLanguage="fr-FR" style={[t.bold(15), { color: ink }]}>{native.fr}</Text>
      <Text style={[t.body(13), { color: sub }]}>{native.label}</Text>
      <QuietButton onQuiet={!sun} label={playing === native.asset ? SOUND_LEAD.stop : SOUND_LEAD.hear} onPress={() => onHear(native.asset)} />
    </> : <Text style={[t.body(13), { color: sub }]}>{SOUND_LEAD.noAudio}</Text>}
    <LinkButton label={details ? 'Hide sound guide' : 'See sound guide and symbol'} onPress={() => setDetails((v) => !v)} />
    {details ? <>
      <Text style={[t.body(13), { color: sub }]}>Sound symbol: /{lead.ipa}/</Text>
      <MouthGuide ipa={lead.ipa} />
    </> : null}
  </Card>;
}
