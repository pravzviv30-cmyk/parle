/**
 * Speak in Citron and Corail (stage 6, S3; board Tabs, Speak cells; Hero
 * Speak). The container reads the old tab's controller (tabs/useSpeakLookData.ts);
 * SpeakBody draws it. Which state, which filled button and which Cloud are
 * speakModel.ts's. The three tiles live in Profile's Learning group now (bn:70).
 */
import { lookRadii } from '../tokens.ts';
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { useSpeakLookData } from '../../tabs/useSpeakLookData.ts';
import { MODE_CHOICES, EVERY_SCENE, LESS_HELP_TITLE, NEXT_CHIP, PREFERENCES_ROUTE, PREPARE_FIRST, SEE_MINUTES, SPEAK_TITLE, START, TALK_SUB, TALK_TITLE, USES_SPEAKING_TIME, CHANGE_VOICE_ROUTE, type AnswerMode } from '../../tutor/speakTabView.ts';
import { CHANGE_VOICE } from '../../tutor/speakView.ts';
import { TUTOR_OFFLINE } from '../../tutor/gate.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { OkMark, SpeakMark } from '../marks/Marks.tsx';
import { IconButton, LinkButton, QuietButton } from '../parts/Buttons.tsx';
import { Card, LeadCard } from '../parts/Card.tsx';
import { Chip, Pill } from '../parts/Chip.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import type { PrimaryAction } from '../parts/partModel.ts';
import { BRIEF_COPY, leadLine, lessHelpShown, sceneBrief, sceneMark, speakCloud, speakPrimary, speakSections, speakState, type SceneBrief, type SpeakState } from './speakModel.ts';
import { LIBRARY_COPY, lockSpokenFor, type LibraryRow } from '../explore/exploreModel.ts';

export type SpeakBodyState = {
  view: SpeakState;
  /** The avatar's initial for the header's Profile button, or null for the plain mark. */ initial: string | null;
  tutorName: string;
  subtitle: string;
  checking: boolean;
  note: string | null;
  rec: { eyebrow: string; title: string; sentence: string; minutes: string | null; prepare: { screen: string; params: object } | null };
  /** The scene's brief (S3b): scenario, goal and the lines you will need; null for a conversation with no scene. */ brief: SceneBrief | null;
  /** Speak's library rows (S3b): Explore's way in, then Prepare. */ library: readonly LibraryRow[];
  answer: AnswerMode;
  correctionsChip: string;
  paceChip: string;
  scenes: { heading: string; rows: readonly { missionId: string; french: string; line: string; state: 'earned' | 'here' | 'ahead'; next: boolean; route: { screen: string; params: object } }[] };
  replay: { french: string; line: string; locked: boolean } | null;
  talk: readonly { label: string; params: object }[];
  tutor: { name: string; caption: string | null; playing: boolean };
  minutes: string;
  outOfTime: { title: string; body: string; action: string } | null;
  cafe: { fr: string; en: string } | null;
  walk: boolean;
};

export type SpeakActions = {
  chooseMode: (key: AnswerMode) => void; start: () => void; checkAgain: () => void; reloadHistory: () => void;
  replay: () => void; talk: (params: object) => void; walk: () => void; tryCafe: () => void; hear: () => void;
  navigate: (screen: string, params?: object) => void;
};

export function SpeakView() {
  const d = useSpeakLookData();
  const view = speakState({ history: d.history, offlineShown: d.offlineShown, outOfTime: d.outOfTime !== null });
  return <SpeakBody actions={d.actions} state={{ ...d, view, answer: d.answer.key,
    rec: { ...d.rec, prepare: d.rec.prepare }, replay: d.replay, brief: sceneBrief(d.rec.prepare?.params.missionId) }} />;
}

const CAFE_TITLE = 'Order a coffee';
const CAFE_LINE = 'Hear, say and compare. Free offline practice. Your recording is temporary and is not graded.';
const CAFE_TRY = 'Try this line';
const LOADING_LINE = 'Finding your next conversation.';
const UNREAD_LINE = 'Your conversation history could not be read just now.';
const UNREAD_RETRY = 'Try loading conversations again';
const WALK = 'Try Walk mode';

export function SpeakBody({ state: s, actions: a }: { state: SpeakBodyState; actions: SpeakActions }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const cloud = speakCloud(s.view);
  const which = speakPrimary(s.view, s.brief !== null);
  const sections = speakSections(s.view);
  const primary: PrimaryAction | undefined = which === null ? undefined
    : which.kind === 'start' ? { label: START, onPress: a.start, waiting: s.checking, waitingLabel: TUTOR_OFFLINE.checking }
    : which.kind === 'checkAgain' ? { label: TUTOR_OFFLINE.retry, onPress: a.checkAgain, waiting: s.checking, waitingLabel: TUTOR_OFFLINE.checking }
    : { label: UNREAD_RETRY, onPress: a.reloadHistory };
  const helper = MODE_CHOICES.find((m) => m.key === s.answer)?.helper(s.tutorName) ?? '';
  const away = s.view === 'offline';
  const onLead = c.inkOnAccent;
  const heading = (words: string) => <Text accessibilityRole="header" style={[t.bold(18), { color: c.ink }]}>{words}</Text>;

  const cafe = s.cafe === null ? null : <Card>
    <Text accessibilityRole="header" style={[t.bold(16), { color: c.ink }]}>{CAFE_TITLE}</Text>
    <Text accessibilityLanguage="fr-FR" style={[t.bold(16), { color: c.ink }]}>{s.cafe.fr}</Text>
    <Text style={[t.body(14), { color: c.muted }]}>{s.cafe.en}</Text>
    <Text style={[t.body(13), { color: c.muted }]}>{CAFE_LINE}</Text>
    <QuietButton onQuiet label={CAFE_TRY} onPress={a.tryCafe} />
  </Card>;

  // One lead card per page (P4): the recommended scene with Start, or, when the tutor cannot connect, the away words with "Check again" (P1).
  const cloudGround = theme === 'citron' ? 'sun' : 'action';
  const lead = <LeadCard>
    {away ? null : <Text style={[t.caps(), { color: onLead, alignSelf: 'flex-start' }]}>{s.rec.eyebrow}</Text>}
    {cloud && s.view !== 'outOfTime' ? <CloudSlot mood={cloud.mood} pose={cloud.pose} size={away ? 120 : 110} ground={cloudGround} /> : null}
    {away ? <>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[t.display(24), { color: onLead, textAlign: 'center' }]}>{TUTOR_OFFLINE.headline}</Text>
      <Text style={[t.body(15), { color: onLead, textAlign: 'center' }]}>{TUTOR_OFFLINE.body}</Text>
    </> : <>
      <Text accessibilityRole="header" style={[t.display(28), { color: onLead, textAlign: 'center' }]}>{s.rec.title}</Text>
      {s.brief === null ? <Text style={[t.body(15), { color: onLead, textAlign: 'center' }]}>{s.rec.sentence}</Text>
        : <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
          <View style={{ gap: 2 }}>
            <Text style={[t.caps(), { color: onLead }]}>{BRIEF_COPY.scenario}</Text>
            <Text style={[t.body(15), { color: onLead }]}>{s.brief.scenario}</Text>
          </View>
          <View style={{ gap: 2 }}>
            <Text style={[t.caps(), { color: onLead }]}>{BRIEF_COPY.goal}</Text>
            <Text style={[t.body(15), { color: onLead }]}>{s.brief.goal}</Text>
          </View>
          {s.brief.lines.length > 0 ? <View style={{ gap: 6 }}>
            <Text style={[t.caps(), { color: onLead }]}>{BRIEF_COPY.lines}</Text>
            {s.brief.lines.map((line) => <View key={line.fr}>
              <Text accessibilityLanguage="fr-FR" style={[t.bold(15), { color: onLead }]}>{line.fr}</Text>
              <Text style={[t.body(13), { color: onLead }]}>{line.en}</Text>
            </View>)}
          </View> : null}
        </View>}
      <View accessibilityRole="radiogroup" accessibilityLabel="How you answer" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 6 }}>
        {MODE_CHOICES.map((m) => <Chip key={m.key} label={m.label} on={s.answer === m.key} onSun onPress={() => a.chooseMode(m.key)} />)}
      </View>
      <Text style={[t.body(13), { color: onLead, textAlign: 'center' }]}>{leadLine({ minutes: s.rec.minutes, uses: USES_SPEAKING_TIME, helper })}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        <Chip onSun label={s.correctionsChip} onPress={() => a.navigate(PREFERENCES_ROUTE.screen)} />
        <Chip onSun label={s.paceChip} onPress={() => a.navigate(PREFERENCES_ROUTE.screen)} />
      </View>
      {s.rec.prepare !== null ? <LinkButton onLead label={PREPARE_FIRST} onPress={() => a.navigate(s.rec.prepare!.screen, s.rec.prepare!.params)} /> : null}
      {s.note !== null ? <Text style={[t.body(13), { color: onLead, textAlign: 'center' }]}>{s.note}</Text> : null}
    </>}
  </LeadCard>;

  return <Page header={<ScreenHeader title={SPEAK_TITLE} trailing={<IconButton label="Profile" onPress={() => a.navigate('Profile')}
    icon={s.initial ? <Text aria-hidden style={[t.bold(16), { color: c.ink }]}>{s.initial}</Text> : <View aria-hidden style={{ width: 6, height: 6, borderRadius: lookRadii.pill, backgroundColor: c.ink }} />} />} />} primary={primary} primaryIn={which?.in ?? 'footer'}>
    <Text style={[t.body(15), { color: c.muted }]}>{s.subtitle}</Text>
    {sections.map((section) => {
      switch (section) {
        case 'loading': return <View key={section} style={{ gap: 12 }}>
          <Text accessibilityLiveRegion="polite" style={[t.body(15), { color: c.muted }]}>{LOADING_LINE}</Text>
          <Skeleton height={260} /><Skeleton height={44} width="50%" /><Skeleton height={180} />
        </View>;
        case 'unread': return <Note key={section}>{UNREAD_LINE}</Note>;
        case 'cafe': return <View key={section}>{cafe}</View>;
        case 'outOfTime': return s.outOfTime === null ? null : <Card key={section}>
          {cloud ? <View style={{ alignItems: 'center' }}><CloudSlot mood={cloud.mood} pose={cloud.pose} size={120} ground="surface" /></View> : null}
          <Text accessibilityRole="header" style={[t.bold(18), { color: c.ink }]}>{s.outOfTime.title}</Text>
          <Text style={[t.body(15), { color: c.ink }]}>{s.outOfTime.body}</Text>
          <QuietButton onQuiet label={s.outOfTime.action} onPress={() => a.navigate('Wall', { entry: 'refused' })} />
        </Card>;
        case 'away': return <View key={section} style={{ gap: 12 }}>{lead}{cafe}</View>;
        case 'lead': return <View key={section} style={{ gap: 8 }}>{lead}{s.walk ? <QuietButton label={WALK} onPress={a.walk} disabled={s.checking} /> : null}</View>;
        case 'scenes': return <View key={section} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            {heading(s.scenes.heading)}
            <View><LinkButton label={EVERY_SCENE.label} onPress={() => a.navigate(EVERY_SCENE.route.screen)} /></View>
          </View>
          <Card list>{s.scenes.rows.map((row, i) => <ListRow key={row.missionId} first={i === 0} title={row.french} detail={row.line}
            leading={<PathMark mark={sceneMark(row.state)} n={i + 1} last={i === s.scenes.rows.length - 1} />}
            trailing={row.next ? <Pill label={NEXT_CHIP} /> : undefined}
            onPress={() => a.navigate(row.route.screen, row.route.params)} />)}</Card>
        </View>;
        case 'lessHelp': return lessHelpShown(s.replay) ? <Card key={section} list>
          <ListRow first title={LESS_HELP_TITLE} detail={`${s.replay!.french}, ${s.replay!.line}`} onPress={a.replay} />
        </Card> : null;
        case 'talk': return <Card key={section} sun>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <CloudSlot mood="speak" pose="sit" size={56} ground="sun" />
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={[t.bold(18), { color: c.inkOnAccent }]}>{TALK_TITLE}</Text>
              <Text style={[t.body(14), { color: c.inkOnAccent }]}>{TALK_SUB}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {s.talk.map((chip) => <Chip key={chip.label} onSun label={chip.label} onPress={() => a.talk(chip.params)} />)}
          </View>
        </Card>;
        case 'library': return <View key={section} style={{ gap: 8 }}>
          {heading(LIBRARY_COPY.heading)}
          <Card list>{s.library.map((row, i) => <ListRow key={row.key} first={i === 0} title={row.title} detail={row.detail}
            lock={row.pill ? { label: row.pill, said: lockSpokenFor(row.pill) } : undefined}
            onPress={() => a.navigate(row.route.screen, row.route.params)} />)}</Card>
        </View>;
        case 'tutorAndMinutes': return <Card key={section}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View aria-hidden style={{ width: 44, height: 44, borderRadius: lookRadii.pill, backgroundColor: c.quiet, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[t.bold(18), { color: c.ink }]}>{s.tutor.name.slice(0, 1)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[t.bold(16), { color: c.ink }]}>{s.tutor.name}</Text>
              <View style={{ alignSelf: 'flex-start' }}><LinkButton label={CHANGE_VOICE} onPress={() => a.navigate(CHANGE_VOICE_ROUTE.screen, CHANGE_VOICE_ROUTE.params)} /></View>
            </View>
            <IconButton label={s.tutor.playing ? `Stop ${s.tutor.name}` : `Hear ${s.tutor.name}`} onPress={a.hear} icon={<SpeakMark size={22} />} />
          </View>
          {s.tutor.caption !== null ? <Text accessibilityLanguage="fr-FR" accessibilityLiveRegion="polite" style={[t.body(15), { color: c.ink }]}>{s.tutor.caption}</Text> : null}
          <Text style={[t.body(14), { color: c.muted }]}>{s.minutes}</Text>
          <LinkButton label={SEE_MINUTES.label} onPress={() => a.navigate(SEE_MINUTES.route.screen)} />
        </Card>;
      }
    })}
  </Page>;
}

/** The joined path's mark: a tick, the next number in sun, or a plain number. */
function PathMark({ mark, n }: { mark: 'done' | 'next' | 'ahead'; n: number; last: boolean }) {
  const { theme, colours: c } = useLook();
  return <View aria-hidden style={{ width: 32, height: 32, borderRadius: lookRadii.pill, alignItems: 'center', justifyContent: 'center',
    backgroundColor: mark === 'next' ? c.sun : c.quiet }}>
    {mark === 'done' ? <OkMark size={18} /> : <Text style={[lookText(theme).bold(14), { color: mark === 'next' ? c.inkOnAccent : c.ink }]}>{n}</Text>}
  </View>;
}
