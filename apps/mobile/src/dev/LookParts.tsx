/**
 * The Mélange parts specimen (stage 6, S2; MF). Developer-only: it draws every
 * shared part and mark in the asked mode, with a working sheet, toast and both
 * ConfirmSheet weights. The lead registers its preview key.
 */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { LookScope, ModeScope, useLook } from '../main/bTheme.tsx';
import * as M from '../look/marks/Marks.tsx';
import { Bar } from '../look/parts/Bar.tsx';
import { IconButton, LinkButton, QuietButton } from '../look/parts/Buttons.tsx';
import { Card, LeadCard } from '../look/parts/Card.tsx';
import { Chip } from '../look/parts/Chip.tsx';
import { ConfirmSheet } from '../look/parts/ConfirmSheet.tsx';
import { Field } from '../look/parts/Field.tsx';
import { ScreenHeader } from '../look/parts/Header.tsx';
import { ListRow } from '../look/parts/ListRow.tsx';
import { Note } from '../look/parts/Note.tsx';
import { Option } from '../look/parts/Option.tsx';
import { Page } from '../look/parts/Page.tsx';
import { Sheet } from '../look/parts/Sheet.tsx';
import { Skeleton } from '../look/parts/Skeleton.tsx';
import { TabBar } from '../look/parts/TabBar.tsx';
import { Toast } from '../look/parts/Toast.tsx';
import { lookText } from '../look/parts/text.ts';
import { lookPage } from '../look/tokens.ts';

const MARKS = Object.entries(M).filter(([, v]) => typeof v === 'function') as [string, (p: M.MarkProps) => React.ReactNode][];
const TABS = [
  { key: 'today', label: 'Today', icon: (p: { size: number; off: boolean }) => <M.TodayMark {...p} /> },
  { key: 'explore', label: 'Explore', icon: (p: { size: number; off: boolean }) => <M.ExploreMark {...p} /> },
  { key: 'speak', label: 'Speak', icon: (p: { size: number; off: boolean }) => <M.SpeakMark {...p} /> },
  { key: 'practice', label: 'Practice', icon: (p: { size: number; off: boolean }) => <M.PracticeMark {...p} /> },
  { key: 'journey', label: 'Journey', icon: (p: { size: number; off: boolean }) => <M.JourneyMark {...p} /> },
];

function Parts({ onBack }: { onBack?: () => void }) {
  const { colours: c } = useLook();
  const t = lookText();
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState<'soft' | 'hard' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState('a');
  const [tab, setTab] = useState('today');
  const [chip, setChip] = useState('Au café');
  const label = (s: string) => <Text style={[t.caps(), { color: c.muted }]}>{s}</Text>;
  return <Page primaryIn="lead" primary={{ label: 'Show a toast', onPress: () => setToast('Saved to your words') }}
    header={<ScreenHeader title="Parts" onBack={onBack} trailing={<IconButton label="More" onPress={() => setSheet(true)} icon={<M.MoreMark size={24} />} />} />}
    overlay={<Toast message={toast} onDone={() => setToast(null)} />}>
    <LeadCard after={<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><Chip label="Bonjour" lang="fr" onSun /><Chip label="Merci" lang="fr" onSun /></View>}>
      <Text style={[t.display(34), { color: c.inkOnAccent }]}>Ready to speak?</Text>
    </LeadCard>
    {label('Chips')}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {['Au café', 'À la gare', 'Chez le médecin'].map((p) => <Chip key={p} label={p} lang="fr" on={chip === p} onPress={() => setChip(p)} />)}
      <Chip label="Œuf" lang="fr" sun />
    </View>
    {label('Buttons')}
    <QuietButton label="Open the sheet" onPress={() => setSheet(true)} />
    <QuietButton label="Ask before a step" onPress={() => setConfirm('soft')} />
    <LinkButton danger label="Ask before deleting" onPress={() => setConfirm('hard')} />
    {label('Field')}
    <Field label="Your name" value={name} onChangeText={setName} placeholder="Camille" textContentType="name" autoComplete="name" />
    <Field label="Email" value="camille@" onChangeText={() => {}} error="That email looks unfinished." />
    {label('Options')}
    <Option label="A little" detail="Five minutes a day" chosen={chosen === 'a'} onPress={() => setChosen('a')} />
    <Option label="A lot" chosen={chosen === 'b'} onPress={() => setChosen('b')} />
    {label('List')}
    <Card list>
      <ListRow first title="Reminders" value="9:00" trailing={<M.GoMark size={20} />} onPress={() => {}} />
      <ListRow title="Delete my account" danger onPress={() => setConfirm('hard')} />
    </Card>
    <Card><Text style={[t.body(16), { color: c.ink }]}>A plain card.</Text></Card>
    <Note>You can change this later.</Note>
    <Note bad>That did not save. Try again.</Note>
    {label('Bar')}
    <Bar done={3} total={5} label="3 of 5 done" />
    <Skeleton height={60} /><Skeleton height={20} width="60%" />
    {label('Marks')}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {MARKS.map(([key, Mark]) => <View key={key} style={{ gap: 4 }}><Mark size={40} /><Mark size={40} off /></View>)}
    </View>
    {label('Tab bar')}
    {/* Edge to edge, as the navigator draws it, so 320 measures the real bar. */}
    <View style={{ marginHorizontal: -lookPage.side }}><TabBar items={TABS} activeKey={tab} onSelect={setTab} /></View>
    <Sheet open={sheet} onClose={() => setSheet(false)} title="A sheet" primary={{ label: 'Done', onPress: () => setSheet(false) }}>
      <Text style={[t.body(16), { color: c.ink }]}>One filled button, here.</Text>
    </Sheet>
    <ConfirmSheet open={confirm !== null} irreversible={confirm === 'hard'} title={confirm === 'hard' ? 'Delete your account?' : 'Stop this lesson?'}
      body={confirm === 'hard' ? 'This cannot be undone.' : 'You can pick it up later.'} cancelLabel="Keep going"
      confirmLabel={confirm === 'hard' ? 'Delete' : 'Stop'} onCancel={() => setConfirm(null)} onConfirm={() => setConfirm(null)} />
  </Page>;
}

export function LookParts({ mode, onBack }: { mode: 'light' | 'dark'; onBack?: () => void }) {
  return <ModeScope mode={mode}>
    <LookScope look="new"><Parts onBack={onBack} /></LookScope>
  </ModeScope>;
}
