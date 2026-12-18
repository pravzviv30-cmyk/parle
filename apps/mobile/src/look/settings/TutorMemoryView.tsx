/**
 * Tutor memory in the new look (stage 6 S7b): the old screen's content
 * (`profile/TutorMemoryScreen.tsx`), read and written through
 * `settings/useTutorMemoryLookData.ts`. The correction style is a row that
 * opens Corrections; "Clear remembered details?" asks with cancel filled and
 * clear quiet in the error colour. No filled button on the page.
 */
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useHardwareBack } from '../../nav/useHardwareBack.ts';
import { useTutorMemoryLookData, type MemoryEdit } from '../../settings/useTutorMemoryLookData.ts';
import { GOAL_PLACEHOLDER } from '../../profile/tutorMemory.ts';
import { MAX_GOAL_CHARS } from '../../profile/memory.ts';
import { useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card } from '../parts/Card.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Option } from '../parts/Option.tsx';
import { Field } from '../parts/Field.tsx';
import { Chip } from '../parts/Chip.tsx';
import { LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { Sheet } from '../parts/Sheet.tsx';
import { ConfirmSheet } from '../parts/ConfirmSheet.tsx';
import { GoMark } from '../marks/Marks.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { tutorMemoryState, type TutorMemoryState } from './tutorMemoryLookModel.ts';

export function TutorMemoryView({ onBack }: { onBack: () => void }) {
  const nav = useNavigation<{ navigate: (screen: string) => void }>();
  const data = useTutorMemoryLookData();
  const [clearing, setClearing] = useState(false);
  const [editing, setEditing] = useState<MemoryEdit | null>(null);
  const [draft, setDraft] = useState('');
  useHardwareBack(clearing || editing !== null, () => { setClearing(false); setEditing(null); });
  return <TutorMemoryBody state={tutorMemoryState(data.input)} clearing={clearing} editing={editing} draft={draft} actions={{
    back: onBack, pause: data.pause, forget: data.forget, removeGoal: data.removeGoal,
    corrections: () => nav.navigate('Corrections'), empty: () => nav.navigate('Missions'),
    setDraft, addGoal: () => { const text = draft; void data.addGoal(text).then((ok) => { if (ok) setDraft(''); }); },
    edit: setEditing,
    saveEdit: () => { const choice = editing; if (choice) void data.saveEdit(choice).then((ok) => { if (ok && data.alive.current) setEditing(null); }); },
    askClear: () => setClearing(true), cancelClear: () => setClearing(false),
    clear: () => { void data.clear().then(() => { if (data.alive.current) setClearing(false); }); },
  }} />;
}

export type TutorMemoryActions = {
  back: () => void; pause: (on: boolean) => void; forget: (en: string) => void; removeGoal: (goal: string) => void;
  corrections: () => void; empty: () => void; setDraft: (text: string) => void; addGoal: () => void;
  edit: (edit: MemoryEdit | null) => void; saveEdit: () => void; askClear: () => void; cancelClear: () => void; clear: () => void;
};

export function TutorMemoryBody({ state: s, actions: a, clearing, editing, draft }: {
  state: TutorMemoryState; actions: TutorMemoryActions; clearing: boolean; editing: MemoryEdit | null; draft: string;
}) {
  const { colours: c } = useLook();
  const t = lookText();
  const [details, setDetails] = useState(false);
  const busy = s.pause.disabled;
  return <>
    <Page header={<ScreenHeader onBack={a.back} />}>
      <Text accessibilityRole="header" style={[t.display('title3'), { color: c.ink }]}>{s.title}</Text>
      <Text style={[t.body('body'), { color: c.muted }]}>{s.summary}</Text>
      <Card>
        <Option single={false} label={s.pause.title} detail={s.pause.detail} chosen={s.pause.on} onPress={() => { if (!busy) a.pause(!s.pause.on); }} />
        <Text style={[t.body('small'), { color: c.muted }]}>{s.hint}</Text>
        <Chip label={details ? 'Hide memory details' : 'What memory uses'} on={details} onPress={() => setDetails(!details)} />
        {details ? s.details.map((line) => <Text key={line} style={[t.body('small'), { color: c.muted }]}>{line}</Text>) : null}
      </Card>
      {s.status !== null ? <Text accessibilityLiveRegion="polite" style={[t.body('body'), { color: c.ink }]}>{s.status}</Text> : null}
      {s.emptyLine !== null ? <Card quiet>
        <Text style={[t.body('body'), { color: c.ink }]}>{s.emptyLine}</Text>
        <QuietButton label={s.emptyAction} onPress={a.empty} />
      </Card> : <Card>
        {s.facts.map((fact) => <Item key={fact.en} title={fact.en} lines={[fact.kind, fact.origin]}>
          <Chip label="Edit" said={`Edit: ${fact.en}`} onPress={() => a.edit({ kind: 'fact', original: fact.en, text: fact.en })} />
          <Chip label={s.forgetOne} said={`${s.forgetOne}: ${fact.en}`} onPress={() => a.forget(fact.en)} />
        </Item>)}
      </Card>}
      {s.showClear ? <LinkButton label={s.clearLabel} onPress={a.askClear} /> : null}

      <Text accessibilityRole="header" style={[t.bold('body'), { color: c.ink }]}>{s.goals.label}</Text>
      <Card>
        <Text style={[t.body('small'), { color: c.muted }]}>{s.goals.sub}</Text>
        {s.goals.items.map((goal) => <Item key={goal} title={goal} lines={[]}>
          <Chip label="Edit" said={`Edit goal: ${goal}`} onPress={() => a.edit({ kind: 'goal', original: goal, text: goal })} />
          <Chip label={s.goals.remove} said={`${s.goals.remove}: ${goal}`} onPress={() => a.removeGoal(goal)} />
        </Item>)}
        {s.goals.room ? <>
          <Field label="Your next goal" value={draft} onChangeText={a.setDraft} placeholder={GOAL_PLACEHOLDER} autoCapitalize="sentences" maxLength={MAX_GOAL_CHARS} onSubmitEditing={a.addGoal} />
          <QuietButton label={s.goals.add} onPress={a.addGoal} disabled={draft.trim().length === 0} />
        </> : null}
      </Card>

      <Card list>
        <ListRow first title={s.correction.title} value={s.correction.value} onPress={a.corrections}
          trailing={<View aria-hidden accessible={false}><GoMark size={20} /></View>} />
      </Card>
      <Text style={[t.body('small'), { color: c.muted }]}>{s.footnote}</Text>
      <CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} ground={s.cloud.ground} size={140} frame={{ alignItems: 'center' }} />
    </Page>
    <Sheet open={editing !== null} onClose={() => a.edit(null)} title={editing?.kind === 'goal' ? 'Edit your goal' : 'Edit remembered detail'}
      primary={editing && editing.text.trim().length > 0 ? { label: 'Save changes', onPress: a.saveEdit } : undefined}>
      {editing ? <Field label={editing.kind === 'fact' ? 'Edit remembered detail' : 'Edit your goal'} value={editing.text} maxLength={MAX_GOAL_CHARS}
        placeholder={editing.kind === 'fact' ? 'e.g. I am learning French for travel' : GOAL_PLACEHOLDER} onChangeText={(text) => a.edit({ ...editing, text })} /> : null}
    </Sheet>
    <ConfirmSheet irreversible open={clearing} title={s.clear.title} body={s.clear.body} cancelLabel={s.clear.cancel} confirmLabel={s.clear.confirm}
      busy={busy} onCancel={a.cancelClear} onConfirm={a.clear} />
  </>;
}

function Item({ title, lines, children }: { title: string; lines: readonly string[]; children: ReactNode }) {
  const { colours: c } = useLook();
  const t = lookText();
  return <View style={{ gap: 6, paddingVertical: 8 }}>
    <Text style={[t.bold('body'), { color: c.ink }]}>{title}</Text>
    {lines.map((line) => <Text key={line} style={[t.body('small'), { color: c.muted }]}>{line}</Text>)}
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{children}</View>
  </View>;
}
