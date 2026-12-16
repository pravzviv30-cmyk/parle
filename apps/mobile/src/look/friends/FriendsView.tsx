/**
 * Friends in the new look (stage 6 S3; board You.dc.html, the two Friends
 * cells). A pushed page with a plain back. The container reads what
 * tabs/FriendsTab.tsx reads (useSocial) and keeps every one of its actions;
 * the body draws friendsModel.ts's state. Block and report sit behind
 * "Friend options" in a sheet (social-systems review, condition 2).
 */
import { lookRadii } from '../tokens.ts';
import { useState, type ReactNode } from 'react';
import { Share, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { useSocial } from '../../friends/useSocial.ts';
import { useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card, LeadCard } from '../parts/Card.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Chip } from '../parts/Chip.tsx';
import { Bar } from '../parts/Bar.tsx';
import { Note } from '../parts/Note.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { Field } from '../parts/Field.tsx';
import { IconButton, LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { GoMark, MoreMark } from '../marks/Marks.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { cloudGroundAllowed } from '../cloud/cloudModel.ts';
import { canReport, friendsState, reasonDraft, type FriendsState } from './friendsModel.ts';

export type FriendsActions = {
  back: () => void; retry: () => void; addFriends: () => void; privacy: () => void; scene: () => void;
  join: (id: string) => void; dismiss: (id: string, action: 'declineChallenge' | 'leaveChallenge') => void; leave: (id: string) => void;
  share: (partner: string) => void; markRead: () => void; react: (id: string, reaction: string) => void;
  openOptions: (id: string) => void; closeOptions: () => void; setReason: (text: string) => void;
  invite: (id: string) => void; remove: (id: string) => void; block: (id: string) => void; report: (id: string) => void;
};
export type FriendsSheet = { friendId: string; reason: string } | null;

export function FriendsView() {
  const goBack = useBackToHome();
  const nav = useNavigation<{ navigate: (screen: string) => void }>();
  const { snapshot: s, error, busy, act, refresh } = useSocial();
  const [manage, setManage] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [shareNote, setShareNote] = useState('');
  const sharePostcard = async (partner: string) => {
    try { await Share.share({ message: `Un peu de français, ensemble. ${s?.self.name} and ${partner} made room for four French conversations together this week on Luvani.` }); }
    catch { setShareNote('The postcard could not be shared just now. Try again.'); }
  };
  const close = () => { setManage(null); setReason(''); };
  const then = (done: Promise<boolean>) => { void done.then((ok) => { if (ok) close(); }); };
  const friend = (id: string) => s?.friends.find((p) => p.id === id);
  const actions: FriendsActions = {
    back: goBack, retry: refresh,
    addFriends: () => nav.navigate('AddFriends'), privacy: () => nav.navigate('SocialSettings'), scene: () => nav.navigate('Missions'),
    join: (id) => void act('acceptChallenge', { id }),
    dismiss: (id, action) => void (action === 'declineChallenge' ? act('declineChallenge', { id }) : act('leaveChallenge', { id })),
    leave: (id) => void act('leaveChallenge', { id }),
    share: (partner) => void sharePostcard(partner),
    markRead: () => void act('read'),
    react: (id, reaction) => void act('react', { id, reaction }),
    openOptions: (id) => { setManage(id); setReason(''); }, closeOptions: close,
    setReason: (text) => setReason(reasonDraft(text)),
    invite: (id) => then(act('inviteChallenge', { id })),
    remove: (id) => then(act('remove', { id })),
    block: (id) => then(act('block', { id })),
    report: (id) => { const f = friend(id); if (f) then(act('report', { id: f.id, reason: reason.trim() })); },
  };
  return <FriendsBody state={friendsState({ snapshot: s, error, busy, shareNote })} sheet={manage ? { friendId: manage, reason } : null} busy={busy} actions={actions} />;
}

export function FriendsBody({ state, sheet, busy, actions }: { state: FriendsState; sheet: FriendsSheet; busy: boolean; actions: FriendsActions }) {
  const { mode, room, colours: c } = useLook();
  const t = lookText();
  const primary = state.primary ? {
    label: state.primary.label,
    onPress: state.primary.key === 'retry' ? actions.retry : state.primary.key === 'setup' ? actions.addFriends : actions.scene,
  } : undefined;
  const notes = <>
    {state.errorNote ? <Note bad>{state.errorNote}</Note> : null}
    {state.busyNote ? <Note>{state.busyNote}</Note> : null}
    {state.shareNote ? <Note>{state.shareNote}</Note> : null}
  </>;
  const header = <ScreenHeader onBack={actions.back} />;
  const heading = (title: string) => <Text accessibilityRole="header" style={[t.display(32), { color: c.ink }]}>{title}</Text>;

  if (state.screen === 'loading' || state.screen === 'error') {
    return <Page header={header} primary={primary}>
      {heading('Friends')}
      {state.screen === 'loading' ? <>
        <Text style={[t.body(16), { color: c.muted }]}>{state.loading}</Text>
        <Skeleton height={120} /><Skeleton height={60} /><Skeleton height={160} />
      </> : null}
      {notes}
    </Page>;
  }

  if (state.screen === 'start') {
    return <Page header={header} primary={primary} secondary={<LinkButton label={state.privacyLink} onPress={actions.privacy} />}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        {state.cloud ? <CloudSlot mood={state.cloud.mood} pose={state.cloud.pose} ground={state.cloud.ground} size={204} /> : null}
        <Text accessibilityRole="header" style={[t.display(32), { color: c.ink, textAlign: 'center' }]}>{state.title}</Text>
        <Text style={[t.body(16), { color: c.ink, textAlign: 'center' }]}>{state.body}</Text>
      </View>
      <Note>{state.privateNote}</Note>
      {notes}
    </Page>;
  }

  const open = sheet ? state.friends.find((f) => f.id === sheet.friendId) : undefined;
  return <Page header={header} primary={primary} primaryIn={state.primary?.in ?? 'footer'}>
    {heading(state.title)}
    {notes}
    <Card list>
      {state.doors.map((d, i) => <ListRow key={d.key} first={i === 0} title={d.title}
        trailing={<View aria-hidden accessible={false}><GoMark size={20} /></View>}
        onPress={d.key === 'add' ? actions.addFriends : actions.privacy} />)}
    </Card>

    <Group title={state.friendsHeading}>
      {state.friends.length === 0 ? <Card>
        <Text style={[t.body(16), { color: c.ink }]}>{state.emptyCircle}</Text>
        <QuietButton label={state.inviteFriend} onPress={actions.addFriends} />
      </Card> : <Card list>
        {state.friends.map((f, i) => <ListRow key={f.id} first={i === 0} title={f.name} detail={f.username}
          leading={<View aria-hidden accessible={false} style={{ width: 40, height: 40, borderRadius: lookRadii.pill, backgroundColor: c.quiet, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[t.bold(16), { color: c.ink }]}>{f.initial}</Text></View>}
          trailing={<IconButton label={`Options for ${f.name}`} onPress={() => actions.openOptions(f.id)} icon={<MoreMark size={22} />} />} />)}
      </Card>}
    </Group>

    <Group title={state.togetherHeading}>
      {state.cloud && cloudGroundAllowed(mode, room, state.cloud.ground) ? <View style={{ alignItems: 'center', marginBottom: -12 }}>
        <CloudSlot mood={state.cloud.mood} pose={state.cloud.pose} ground={state.cloud.ground} host="perch" size={104} />
      </View> : null}
      {state.challenges.map((ch) => {
        if (ch.kind === 'pending') return <Card key={ch.id}>
          <Text style={[t.bold(18), { color: c.ink }]}>{ch.title}</Text>
          <Text style={[t.body(16), { color: c.muted }]}>{ch.line}</Text>
          {ch.join ? <QuietButton label={ch.join} onPress={() => actions.join(ch.id)} /> : null}
          <LinkButton label={ch.dismiss.label} onPress={() => actions.dismiss(ch.id, ch.dismiss.action)} />
        </Card>;
        if (ch.kind === 'finished') return <Card key={ch.id}>
          <Text accessibilityLanguage="fr-FR" style={[t.display(22), { color: c.ink }]}>{ch.french}</Text>
          <Text style={[t.body(16), { color: c.muted }]}>{ch.line}</Text>
          <QuietButton label={ch.share} onPress={() => actions.share(ch.partner)} />
        </Card>;
        const ink = ch.lead ? c.inkOnAccent : c.ink;
        const body = <>
          <Text style={[t.bold(16), { color: ink, textAlign: 'center' }]}>{ch.title}</Text>
          <Text style={[t.display(24), { color: ink, textAlign: 'center' }]}>{ch.total}</Text>
          <View style={{ alignSelf: 'stretch', marginVertical: 6 }}><Bar done={ch.done} total={ch.target} label={`${ch.total}, together`} /></View>
          <Text style={[t.body(14), { color: ink, textAlign: 'center' }]}>{ch.explain}</Text>
        </>;
        if (ch.lead) return <View key={ch.id} style={{ gap: 4 }}>
          <LeadCard>{body}</LeadCard>
          <LinkButton label={ch.leave} onPress={() => actions.leave(ch.id)} />
        </View>;
        return <Card key={ch.id}>{body}
          <QuietButton label={ch.scene} onPress={actions.scene} />
          <LinkButton label={ch.leave} onPress={() => actions.leave(ch.id)} />
        </Card>;
      })}
      <Text style={[t.body(14), { color: c.muted }]}>{state.idea}</Text>
    </Group>

    <Group title={state.noticesHeading}>
      {state.markRead ? <QuietButton label={state.markRead} onPress={actions.markRead} /> : null}
      {state.noticesEmpty ? <Text style={[t.body(14), { color: c.muted }]}>{state.noticesEmpty}</Text> : null}
      {state.notices.map((n) => <Card key={n.id}>
        <Text style={[t.body(16), { color: c.ink }]}>{n.body}</Text>
        <Text style={[t.body(14), { color: c.muted }]}>{n.week}</Text>
        {n.reactions.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {n.reactions.map((r) => <Chip key={r.label} label={r.label} lang={r.lang} on={r.on} onPress={() => actions.react(n.id, r.label)} />)}
        </View> : null}
      </Card>)}
    </Group>

    <Sheet open={open !== undefined} onClose={actions.closeOptions} title={open ? `${state.options.title}, ${open.name}` : state.options.title}>
      {open && sheet ? <>
        {open.canInvite ? <QuietButton label={state.options.actions[0]!} onPress={() => actions.invite(open.id)} /> : null}
        <Text style={[t.body(14), { color: c.muted }]}>{state.options.note}</Text>
        <QuietButton label={state.options.actions[1]!} disabled={busy} onPress={() => actions.remove(open.id)} />
        <QuietButton label={state.options.actions[2]!} disabled={busy} onPress={() => actions.block(open.id)} />
        <Field label={state.options.reasonLabel} value={sheet.reason} onChangeText={actions.setReason} placeholder={state.options.reasonPlaceholder} maxLength={500} />
        <LinkButton danger label={state.options.actions[3]!} disabled={!canReport(sheet.reason, busy)} onPress={() => actions.report(open.id)} />
      </> : null}
    </Sheet>
  </Page>;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { colours: c } = useLook();
  return <View style={{ gap: 8 }}>
    <Text accessibilityRole="header" style={[lookText().bold(18), { color: c.ink }]}>{title}</Text>
    {children}
  </View>;
}
