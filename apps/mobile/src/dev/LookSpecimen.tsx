/**
 * The Mélange specimen (stage 6 S1; one theme since MF), at `?preview=look-specimen&mode=light|dark`.
 * Developer-only: it draws every token pair with its measured contrast, the
 * type scale, the three buttons, and a P1 failure block in light and in dark,
 * which is the founder's look at the errors (#B3261E and #FF8A8A, in
 * palette.ts). Nothing here is a control except Back; the buttons are drawn,
 * not pressable, so the page has no control that does nothing.
 *
 * The fonts load only with EXPO_PUBLIC_LUVANI_REDESIGN=1; without it the
 * system font stands in.
 */
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from '../components.tsx';
import { contrast } from '../testing/contrast.ts';
import { lookText } from '../look/parts/text.ts';
import { lookColours, lookHeights, lookLines, lookPage, lookRadii, lookType, type LookColours } from '../look/tokens.ts';

type Mode = 'light' | 'dark';
type Key = keyof LookColours;

/** The pairs look/tokens.test.ts pins: label, words or mark, what it sits on, the floor. Text needs 4.5 and a shape 3 (R10). */
const PAIRS: ReadonlyArray<readonly [string, Key, Key, number]> = [
  ['Ink on ground', 'ink', 'ground', 4.5],
  ['Ink on surface', 'ink', 'surface', 4.5],
  ['Ink on quiet', 'ink', 'quiet', 4.5],
  ['Muted on ground', 'muted', 'ground', 4.5],
  ['Muted on surface', 'muted', 'surface', 4.5],
  ['Muted on quiet', 'muted', 'quiet', 4.5],
  ['Label on action', 'onAction', 'action', 4.5],
  ['Action on ground', 'action', 'ground', 3],
  ['Action on surface', 'action', 'surface', 3],
  ['Ink on sun', 'inkOnAccent', 'sun', 4.5],
  ['Ink on second', 'inkOnAccent', 'second', 4.5],
  ['Ink on third', 'inkOnAccent', 'third', 4.5],
  ['Ink on selected', 'inkOnAccent', 'soft', 4.5],
  ['Error on ground', 'error', 'ground', 4.5],
  ['Error on surface', 'error', 'surface', 4.5],
  ['Error on quiet', 'error', 'quiet', 4.5],
  ['On ink on ink', 'onInk', 'ink', 4.5],
];

function Section({ title, c, children }: { title: string; c: LookColours; children: ReactNode }) {
  return <View style={{ gap: lookPage.gap }}>
    <Text accessibilityRole="header" style={[lookText().caps(), { color: c.muted }]}>{title}</Text>
    {children}
  </View>;
}

function PairRow({ label, fg, bg, floor }: { label: string; fg: string; bg: string; floor: number }) {
  const ratio = contrast(fg, bg);
  const t = lookText();
  return <View style={{ minHeight: lookHeights.row, borderRadius: lookRadii.tile, backgroundColor: bg, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Text style={[t.bold(16), { color: fg, flex: 1 }]}>{label}</Text>
    <Text style={[t.bold(14), { color: fg }]}>{`${ratio.toFixed(2)} (needs ${floor})`}</Text>
  </View>;
}

function TypeScale({ c }: { c: LookColours }) {
  const t = lookText();
  const d = lookType.display;
  const x = lookType.text;
  return <View style={{ gap: 8 }}>
    <Text style={[t.display(d.wordmark), { color: c.ink }]}>Luvani</Text>
    <Text style={[t.display(d.title1), { color: c.ink }]}>Bonjour, Élodie</Text>
    <Text style={[t.display(d.title2), { color: c.ink }]}>Ready to speak?</Text>
    <Text style={[t.display(d.title3), { color: c.ink }]}>« Un œuf, s’il vous plaît »</Text>
    <Text style={[t.body(x.large), { color: c.ink }]}>Large, 18. A line you read first.</Text>
    <Text style={[t.body(x.body), { color: c.ink }]}>Body, 16. Say it the way you would in a café, and the tutor answers.</Text>
    <Text style={[t.bold(x.body), { color: c.ink }]}>Body bold, 16.</Text>
    <Text style={[t.strong(x.body), { color: c.ink }]}>Body ExtraBold, 16, the link.</Text>
    <Text style={[t.body(x.small), { color: c.muted }]}>Small, 14. A second line in the muted ink.</Text>
    <Text style={[t.caps(), { color: c.muted }]}>Caps label, 13</Text>
    <Text style={[t.bold(x.tab), { color: c.ink }]}>Tab label, 11</Text>
  </View>;
}

function Buttons({ c }: { c: LookColours }) {
  const t = lookText();
  return <View style={{ gap: lookPage.gap }}>
    <View accessibilityLabel="Filled button, drawn" style={{ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, backgroundColor: c.action, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
      <Text style={[t.bold(17), { color: c.onAction }]}>Start speaking</Text>
    </View>
    <View accessibilityLabel="Quiet button, drawn" style={{ minHeight: lookHeights.quiet, borderRadius: lookRadii.pill, borderWidth: lookLines.outline, borderColor: c.ink, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
      <Text style={[t.bold(17), { color: c.ink }]}>Not now</Text>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
      <View accessibilityLabel="Link, drawn" style={{ minHeight: lookHeights.target, justifyContent: 'center' }}><Text style={[t.strong(16), { color: c.ink, textDecorationLine: 'underline' }]}>See every scene</Text></View>
      <View accessibilityLabel="Danger link, drawn" style={{ minHeight: lookHeights.target, justifyContent: 'center' }}><Text style={[t.strong(16), { color: c.error, textDecorationLine: 'underline' }]}>Delete this text</Text></View>
    </View>
  </View>;
}

/** P1: a failure says what happened in plain words, and the retry takes the one filled slot. */
export function FailureBlock({ mode }: { mode: Mode }) {
  const c = lookColours[mode];
  const t = lookText();
  return <View style={{ backgroundColor: c.ground, borderRadius: lookRadii.card, padding: lookPage.side, gap: lookPage.gapWide }}>
    <Text style={[t.caps(), { color: c.muted }]}>{`Mélange, ${mode}`}</Text>
    <View style={{ backgroundColor: c.surface, borderRadius: lookRadii.note, borderWidth: lookLines.error, borderColor: c.error, padding: 16, gap: 6 }}>
      <Text style={[t.display(lookType.display.title3), { color: c.ink }]}>Journey could not be loaded</Text>
      <Text style={[t.bold(16), { color: c.error }]}>Check your connection, then try again.</Text>
    </View>
    <View style={{ minHeight: lookHeights.field, borderRadius: lookRadii.field, borderWidth: lookLines.field, borderColor: c.error, backgroundColor: c.surface, justifyContent: 'center', paddingHorizontal: 16 }}>
      <Text style={[t.body(16), { color: c.muted }]}>Password</Text>
    </View>
    <Text style={[t.bold(14), { color: c.error }]}>That password did not work.</Text>
    <View accessibilityLabel="Try again, drawn" style={{ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, backgroundColor: c.action, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={[t.bold(17), { color: c.onAction }]}>Try again</Text>
    </View>
  </View>;
}

export function LookSpecimen({ mode, onBack }: { mode: Mode; onBack?: () => void }) {
  const c = lookColours[mode];
  const t = lookText();
  const insets = useSafeAreaInsets();
  return <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 48, paddingHorizontal: lookPage.side, gap: 28 }}>
    {onBack ? <Press onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to the preview list" style={{ minHeight: lookHeights.target, alignSelf: 'flex-start', justifyContent: 'center' }}>
      <Text style={[t.bold(16), { color: c.ink }]}>Back</Text>
    </Press> : null}
    <Text accessibilityRole="header" style={[t.display(lookType.display.title2), { color: c.ink }]}>{`Mélange, ${mode}`}</Text>
    <Section title="Token pairs" c={c}>
      {PAIRS.map(([label, fg, bg, floor]) => <PairRow key={label} label={label} fg={c[fg]} bg={c[bg]} floor={floor} />)}
    </Section>
    <Section title="Type scale" c={c}><TypeScale c={c} /></Section>
    <Section title="Buttons" c={c}><Buttons c={c} /></Section>
    <Section title="Failure in light and dark" c={c}>
      <FailureBlock mode="light" />
      <FailureBlock mode="dark" />
    </Section>
  </ScrollView>;
}
