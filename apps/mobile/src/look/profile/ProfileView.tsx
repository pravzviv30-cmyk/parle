/**
 * Profile in the new look (stage 6 S3; board You.dc.html "Profile" and
 * "Profile · below the fold"). A pushed page: a plain back, a labelled
 * Settings button, no tab bar (N12, N13). The container reads what
 * `tabs/ProfileTab.tsx` reads, through `tabs/useProfileLookData.ts`; the body
 * draws `profileModel.ts`'s state. The name and voice sheets keep the old
 * behaviour in the parts until batch 8 draws them; Help opens Settings' own.
 */
import { lookRadii } from '../tokens.ts';
import { useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { RootStackParamList, TabParamList } from '../../nav/types.ts';
import { toTab } from '../../nav/leave.ts';
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { lockSpoken, requiredPlan, tapThrough, unlockPlanName, type FeatureAccess, type LockedFeature } from '../../access/featureAccess.ts';
import { TUTOR_VOICE_OPTIONS, TUTOR_VOICE_SUB, TUTOR_VOICE_TITLE, type TutorVoiceKey } from '../../tutor/tutorVoice.ts';
import { useProfileLookData, useVoiceSample } from '../../tabs/useProfileLookData.ts';
import { useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card } from '../parts/Card.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Tile } from '../parts/Tile.tsx';
import { Chip } from '../parts/Chip.tsx';
import { QuietButton } from '../parts/Buttons.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { Field } from '../parts/Field.tsx';
import { Option } from '../parts/Option.tsx';
import { GoMark } from '../marks/Marks.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { profileState, type ProfileState, type ProfileTarget } from './profileModel.ts';

type Nav = {
  navigate: (screen: string, params?: object) => void;
  popTo: (name: 'Tabs', params: { screen: keyof TabParamList }) => void;
  setParams: (params: object) => void;
};

export function ProfileView() {
  const goBack = useBackToHome();
  const nav = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'Profile'>>();
  const data = useProfileLookData();
  const sample = useVoiceSample();
  const [sheet, setSheet] = useState<'none' | 'name' | 'tutorVoice'>(route.params?.sheet === 'tutorVoice' ? 'tutorVoice' : 'none');
  const [draft, setDraft] = useState(data.name);

  // The one-shot request from Home and Speak ("Change voice"), as ProfileTab consumes it.
  useEffect(() => {
    if (route.params?.sheet !== 'tutorVoice') return;
    setSheet('tutorVoice');
    nav.setParams({ sheet: undefined });
  }, [nav, route.params?.sheet]);

  const locked = (feature: LockedFeature, go: () => void) => tapThrough(data.locks.access as (f: LockedFeature) => FeatureAccess, feature, data.locks.open, go);
  const open = (target: ProfileTarget) => {
    switch (target) {
      case 'editName': setDraft(data.name); setSheet('name'); return;
      case 'tutorVoice': setSheet('tutorVoice'); return;
      case 'help': nav.navigate('Settings'); return;
      case 'plan': nav.navigate(data.planTarget === 'Wall' ? 'Wall' : 'Subscription', data.planTarget === 'Wall' ? { entry: 'settings' } : undefined); return;
      case 'stat:Streak': nav.navigate('Streak'); return;
      case 'stat:MyFrench': case 'journey': toTab(nav, 'MyFrench'); return;
      case 'TutorMemory': locked('tutorMemory', () => nav.navigate('TutorMemory')); return;
      // Speak's tile opens it directly and shows the lock (tutor/speakTabView.ts speakTiles).
      case 'SoundJourneyTile': nav.navigate('SoundJourney'); return;
      case 'sounds': locked('sounds', () => (data.hasSoundJourney ? nav.navigate('SoundJourney') : toTab(nav, 'MyFrench'))); return;
      default: nav.navigate(target);
    }
  };
  const closeVoice = () => { sample.stop(); setSheet('none'); };

  return <>
    <ProfileBody state={profileState(data.input)} actions={{ back: goBack, settings: () => nav.navigate('Settings'), open }} />
    <Sheet open={sheet === 'name'} onClose={() => setSheet('none')} title="Your name"
      primary={{ label: 'Save', onPress: () => { const next = draft.trim(); if (next.length > 0) data.saveName(next); setSheet('none'); } }}>
      <SheetLine>What your tutor calls you at the start of a session.</SheetLine>
      <Field label="Your name" value={draft} onChangeText={setDraft} placeholder="e.g. James" />
    </Sheet>
    <Sheet open={sheet === 'tutorVoice'} onClose={closeVoice} title={TUTOR_VOICE_TITLE}>
      <SheetLine>{TUTOR_VOICE_SUB}</SheetLine>
      {TUTOR_VOICE_OPTIONS.map((o) => (
        <View key={o.value} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Option label={o.label} detail={o.gloss} chosen={data.voice === o.value} onPress={() => data.chooseVoice(o.value as TutorVoiceKey)} />
          </View>
          <Chip label={sample.playing === o.value ? `Stop ${o.label}` : `Hear ${o.label}`} on={sample.playing === o.value} onPress={() => sample.hear(o.value as TutorVoiceKey)} />
        </View>
      ))}
    </Sheet>
  </>;
}

function SheetLine({ children }: { children: string }) {
  const { theme, colours: c } = useLook();
  return <Text style={[lookText(theme).body(16), { color: c.muted }]}>{children}</Text>;
}

export type ProfileActions = { back: () => void; settings: () => void; open: (target: ProfileTarget) => void };

export function ProfileBody({ state, actions }: { state: ProfileState; actions: ProfileActions }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  return <Page header={<ScreenHeader onBack={actions.back} trailing={<Chip label={state.header.settings} onPress={actions.settings} />} />}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View aria-hidden accessible={false} style={{ width: 56, height: 56, borderRadius: lookRadii.pill, backgroundColor: c.quiet, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={[t.display(24), { color: c.ink }]}>{state.identity.initial}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={[t.display(28), { color: c.ink }]}>{state.identity.name}</Text>
        {state.identity.since ? <Text style={[t.body(14), { color: c.muted }]}>{state.identity.since}</Text> : null}
      </View>
      <Chip label={state.identity.edit} onPress={() => actions.open('editName')} />
    </View>

    <View style={{ flexDirection: 'row', gap: 8 }}>
      {state.tiles.map((tile) => <View key={tile.key} style={{ flex: 1 }}>
        <Tile column title={tile.title} detail={tile.detail} tone={tile.tone} onPress={() => actions.open(tile.open)} />
      </View>)}
    </View>

    <Card quiet>
      <Text style={[t.bold(13), { color: c.muted }]}>{state.plan.eyebrow}</Text>
      {state.plan.title ? <Text style={[t.display(22), { color: c.ink }]}>{state.plan.title}</Text> : null}
      <Text style={[t.body(14), { color: c.ink }]}>{state.plan.line}</Text>
      <QuietButton label={state.plan.action} onPress={() => actions.open('plan')} />
    </Card>

    {state.groups.map((group) => <Group key={group.title} title={group.title}>
      <Card list>
        {group.rows.map((row, i) => <ListRow key={row.key} first={i === 0} title={row.title} detail={row.detail}
          leading={row.avatar ? <View aria-hidden accessible={false} style={{ width: 40, height: 40, borderRadius: lookRadii.pill, backgroundColor: c.quiet, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[t.bold(16), { color: c.ink }]}>{row.avatar}</Text></View> : undefined}
          lock={row.locked && row.lock ? { label: unlockPlanName(requiredPlan(row.lock)), said: lockSpoken(requiredPlan(row.lock)) } : undefined}
          trailing={row.locked && row.lock ? undefined : <View aria-hidden accessible={false}><GoMark size={20} /></View>}
          onPress={() => actions.open(row.open)} />)}
      </Card>
    </Group>)}

    <View style={{ alignItems: 'center', marginTop: 24 }}>
      <CloudSlot mood={state.cloud.mood} pose={state.cloud.pose} ground={state.cloud.ground} size={166} />
    </View>
  </Page>;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const { theme, colours: c } = useLook();
  return <View style={{ gap: 8 }}>
    <Text accessibilityRole="header" style={[lookText(theme).bold(16), { color: c.ink }]}>{title}</Text>
    {children}
  </View>;
}
