/**
 * Cloud's stills (stage 6, S2), developer-only: every ported mood sitting,
 * every ported pose idle, `hold` with each item, at 90 points on the theme's
 * ground, plus one Corail host on the action ground, which draws nothing (P7).
 */
import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from '../components.tsx';
import { LookScope, ModeScope, ThemeScope, useLook } from '../main/bTheme.tsx';
import { CloudSlot } from '../look/cloud/CloudSlot.tsx';
import { CLOUD_STILL_MOODS, CLOUD_STILL_POSES, type CloudItem } from '../look/cloud/cloudModel.ts';
import { lookHeights, lookPage, lookType, type LookTheme } from '../look/tokens.ts';

const SIZE = 90;
const ITEMS: readonly CloudItem[] = ['cup', 'mail', 'card'];

function Cell({ label, children }: { label: string; children: ReactNode }) {
  const { colours } = useLook();
  return (
    <View style={{ alignItems: 'center', width: SIZE + 8, marginBottom: 12 }}>
      {children}
      <Text style={{ color: colours.ink, fontSize: lookType.text.small }}>{label}</Text>
    </View>
  );
}

function Grid() {
  const { colours } = useLook();
  const row = { flexDirection: 'row' as const, flexWrap: 'wrap' as const };
  const head = { color: colours.ink, fontSize: lookType.text.large, marginVertical: 8 };
  return (
    <>
      <Text style={head}>Moods, sitting</Text>
      <View style={row}>{CLOUD_STILL_MOODS.map((mood) => <Cell key={mood} label={mood}><CloudSlot mood={mood} pose="sit" size={SIZE} ground="ground" /></Cell>)}</View>
      <Text style={head}>Poses, idle</Text>
      <View style={row}>
        {CLOUD_STILL_POSES.filter((p) => p !== 'hold').map((pose) => <Cell key={pose} label={pose}><CloudSlot mood="idle" pose={pose} size={SIZE} ground="ground" /></Cell>)}
        {ITEMS.map((item) => <Cell key={item} label={`hold ${item}`}><CloudSlot mood="idle" pose="hold" item={item} size={SIZE} ground="ground" /></Cell>)}
      </View>
    </>
  );
}

function CorailOnAction() {
  const { colours } = useLook();
  return (
    <View style={{ backgroundColor: colours.action, minHeight: SIZE, padding: 8, marginTop: 8 }}>
      <Text style={{ color: colours.onAction, fontSize: lookType.text.small }}>Corail, action ground: no Cloud (P7)</Text>
      <CloudSlot mood="idle" size={SIZE} ground="action" />
    </View>
  );
}

export function LookCloud({ theme, mode, onBack }: { theme: LookTheme; mode: 'light' | 'dark'; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  const [scoped, setScoped] = useState<LookTheme>(theme);
  const [corail, setCorail] = useState<LookTheme>('corail');
  return (
    <ModeScope mode={mode}>
      <LookScope look="new">
        <ThemeScope theme={scoped} setTheme={setScoped}>
          <Page insets={insets.top} onBack={onBack}>
            <Grid />
            <ThemeScope theme={corail} setTheme={setCorail}><CorailOnAction /></ThemeScope>
          </Page>
        </ThemeScope>
      </LookScope>
    </ModeScope>
  );
}

function Page({ insets, onBack, children }: { insets: number; onBack?: () => void; children: ReactNode }) {
  const { colours } = useLook();
  return (
    <ScrollView style={{ backgroundColor: colours.ground }} contentContainerStyle={{ paddingTop: insets + 8, paddingHorizontal: lookPage.side, paddingBottom: 48 }}>
      {onBack ? <Press onPress={onBack} accessibilityRole="button" accessibilityLabel="Back to the preview list" style={{ minHeight: lookHeights.target, alignSelf: 'flex-start', justifyContent: 'center' }}>
        <Text style={{ color: colours.ink, fontSize: lookType.text.body }}>Back</Text>
      </Press> : null}
      {children}
    </ScrollView>
  );
}
