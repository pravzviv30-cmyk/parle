/**
 * The Citron and Corail specimen (stage 6 S1), at `?preview=look-specimen&look=citron|corail&mode=light|dark`.
 * Developer-only: it draws every token pair with its measured contrast, the
 * type scale, the three buttons, and a P1 failure block in dark in both themes,
 * which is the founder's look at the dark errors (#FF9EB0 and #FF8FA3, in
 * palette.ts). Nothing here is a control except Back; the buttons are drawn,
 * not pressable, so the page has no control that does nothing.
 *
 * The fonts load only with EXPO_PUBLIC_LUVANI_REDESIGN=1; without it the
 * system font stands in.
 */
import type { ReactNode } from 'react';
import { ScrollView, Text, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from '../components.tsx';
import { contrast } from '../testing/contrast.ts';
import { lookColours, lookFonts, lookHeights, lookLines, lookPage, lookRadii, lookType, type LookColours, type LookTheme } from '../look/tokens.ts';

type Mode = 'light' | 'dark';
type Key = keyof LookColours;

/**
 * The pairs contrast.py measures: label, words or mark, what it sits on, the
 * floor. Text needs 4.5 and a shape 3 (R10). Corail's second accent carries no
 * text (its "today" is the sun), so its pair is an icon's, at 3.
 */
const PAIRS: ReadonlyArray<readonly [string, Key, Key, number | Readonly<Record<LookTheme, number>>]> = [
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
  ['Ink on second', 'inkOnAccent', 'second', { citron: 4.5, corail: 3 }],
  ['Error on ground', 'error', 'ground', 4.5],
  ['Error on surface', 'error', 'surface', 4.5],
  ['Error on quiet', 'error', 'quiet', 4.5],
  ['Toast words on ink', 'surface', 'ink', 4.5],
  ['On ink on ink', 'onInk', 'ink', 4.5],
];

function fontsOf(theme: LookTheme) {
  const f = lookFonts[theme];
  const tracking = (size: number) => f.tracking * size;
  return {
    display: (size: number): TextStyle => ({ fontFamily: f.display, fontSize: size, lineHeight: Math.round(size * lookType.display.lineHeight), letterSpacing: tracking(size) }),
    body: (size: number): TextStyle => ({ fontFamily: f.text, fontSize: size, lineHeight: Math.round(size * lookType.text.bodyLineHeight), letterSpacing: tracking(size) }),
    bold: (size: number): TextStyle => ({ fontFamily: f.textBold, fontSize: size, lineHeight: Math.round(size * lookType.text.bodyLineHeight), letterSpacing: tracking(size) }),
    caps: (): TextStyle => ({ fontFamily: f.textStrong, fontSize: lookType.text.caps, letterSpacing: lookType.text.capsTracking * lookType.text.caps, textTransform: 'uppercase' }),
  };
}

function Section({ title, c, theme, children }: { title: string; c: LookColours; theme: LookTheme; children: ReactNode }) {
  return <View style={{ gap: lookPage.gap }}>
    <Text accessibilityRole="header" style={[fontsOf(theme).caps(), { color: c.muted }]}>{title}</Text>
    {children}
  </View>;
}

function PairRow({ label, fg, bg, floor, theme }: { label: string; fg: string; bg: string; floor: number; theme: LookTheme }) {
  const ratio = contrast(fg, bg);
  const t = fontsOf(theme);
  return <View style={{ minHeight: lookHeights.row, borderRadius: lookRadii.tile, backgroundColor: bg, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <Text style={[t.bold(16), { color: fg, flex: 1 }]}>{label}</Text>
    <Text style={[t.bold(14), { color: fg }]}>{`${ratio.toFixed(2)} (needs ${floor})`}</Text>
  </View>;
}

function TypeScale({ c, theme }: { c: LookColours; theme: LookTheme }) {
  const t = fontsOf(theme);
  const d = lookType.display;
  const x = lookType.text;
  return <View style={{ gap: 8 }}>
    <Text style={[t.display(d.wordmark), { color: c.ink }]}>Luvani</Text>
    <Text style={[t.display(d.title1), { color: c.ink }]}>Bonjour</Text>
    <Text style={[t.display(d.title2), { color: c.ink }]}>Ready to speak?</Text>
    <Text style={[t.display(d.title3), { color: c.ink }]}>Your week in French</Text>
    <Text style={[t.body(x.large), { color: c.ink }]}>Large, 18. A line you read first.</Text>
    <Text style={[t.body(x.body), { color: c.ink }]}>Body, 16. Say it the way you would in a café, and the tutor answers.</Text>
    <Text style={[t.bold(x.body), { color: c.ink }]}>Body bold, 16.</Text>
    <Text style={[t.body(x.small), { color: c.muted }]}>Small, 14. A second line in the muted ink.</Text>
    <Text style={[t.caps(), { color: c.muted }]}>Caps label, 13</Text>
    <Text style={[t.bold(x.tab), { color: c.ink }]}>Tab label, 11</Text>
  </View>;
}

function Buttons({ c, theme }: { c: LookColours; theme: LookTheme }) {
  const t = fontsOf(theme);
  return <View style={{ gap: lookPage.gap }}>
    <View accessibilityLabel="Filled button, drawn" style={{ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, backgroundColor: c.action, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
      <Text style={[t.bold(18), { color: c.onAction }]}>Start speaking</Text>
    </View>
    <View accessibilityLabel="Quiet button, drawn" style={{ minHeight: lookHeights.quiet, borderRadius: lookRadii.pill, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
      <Text style={[t.bold(16), { color: c.ink }]}>Not now</Text>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
      <View accessibilityLabel="Link, drawn" style={{ minHeight: lookHeights.target, justifyContent: 'center' }}><Text style={[t.bold(16), { color: c.ink, textDecorationLine: 'underline' }]}>See every scene</Text></View>
      <View accessibilityLabel="Danger link, drawn" style={{ minHeight: lookHeights.target, justifyContent: 'center' }}><Text style={[t.bold(16), { color: c.error, textDecorationLine: 'underline' }]}>Delete this text</Text></View>
    </View>
  </View>;
}

/** P1: a failure says what happened in plain words, and the retry takes the one filled slot. */
export function FailureBlock({ theme, mode }: { theme: LookTheme; mode: Mode }) {
  const c = lookColours[theme][mode];
  const t = fontsOf(theme);
  return <View style={{ backgroundColor: c.ground, borderRadius: lookRadii.card[theme], padding: lookPage.side, gap: lookPage.gapWide }}>
    <Text style={[t.caps(), { color: c.muted }]}>{`${theme === 'citron' ? 'Citron' : 'Corail'}, ${mode}`}</Text>
    <View style={{ backgroundColor: c.surface, borderRadius: lookRadii.note, borderWidth: lookLines.error, borderColor: c.error, padding: 16, gap: 6 }}>
      <Text style={[t.display(lookType.display.title3), { color: c.ink }]}>Journey could not be loaded</Text>
      <Text style={[t.bold(16), { color: c.error }]}>Check your connection, then try again.</Text>
    </View>
    <View style={{ minHeight: lookHeights.field, borderRadius: lookRadii.field, borderWidth: lookLines.field, borderColor: c.error, backgroundColor: c.surface, justifyContent: 'center', paddingHorizontal: 16 }}>
      <Text style={[t.body(16), { color: c.muted }]}>Password</Text>
    </View>
    <Text style={[t.bold(14), { color: c.error }]}>That password did not work.</Text>
    <View accessibilityLabel="Try again, drawn" style={{ minHeight: lookHeights.filled, borderRadius: lookRadii.pill, backgroundColor: c.action, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={[t.bold(18), { color: c.onAction }]}>Try again</Text>
    </View>
  </View>;
}

export function LookSpecimen({ theme, mode, onBack }: { theme: LookTheme; mode: Mode; onBack?: () => void }) {
  const c = lookColours[theme][mode];
  const t = fontsOf(theme);
  const insets = useSafeAreaInsets();
  return <ScrollView style={{ flex: 1, backgroundColor: c.ground }} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 48, paddingHorizontal: lookPage.side, gap: 28 }}>
    {onBack ? <Press onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to the preview list" style={{ minHeight: lookHeights.target, alignSelf: 'flex-start', justifyContent: 'center' }}>
      <Text style={[t.bold(16), { color: c.ink }]}>Back</Text>
    </Press> : null}
    <Text accessibilityRole="header" style={[t.display(lookType.display.title2), { color: c.ink }]}>{`${theme === 'citron' ? 'Citron' : 'Corail'}, ${mode}`}</Text>
    <Section title="Token pairs" c={c} theme={theme}>
      {PAIRS.map(([label, fg, bg, floor]) => <PairRow key={label} label={label} fg={c[fg]} bg={c[bg]} floor={typeof floor === 'number' ? floor : floor[theme]} theme={theme} />)}
    </Section>
    <Section title="Type scale" c={c} theme={theme}><TypeScale c={c} theme={theme} /></Section>
    <Section title="Buttons" c={c} theme={theme}><Buttons c={c} theme={theme} /></Section>
    <Section title="Failure in dark, both themes" c={c} theme={theme}>
      <FailureBlock theme="citron" mode="dark" />
      <FailureBlock theme="corail" mode="dark" />
    </Section>
  </ScrollView>;
}
