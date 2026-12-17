/**
 * Cloud's stills (stage 6, S2), developer-only: every ported mood sitting,
 * every ported pose idle, `hold` with each item, at 90 points on periwinkle,
 * which takes Cloud in both modes, plus one host on the dark ground, which
 * draws nothing (MIX.md "Cloud", MF).
 */
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from '../components.tsx';
import { LookScope, ModeScope, useLook } from '../main/bTheme.tsx';
import { CloudSlot } from '../look/cloud/CloudSlot.tsx';
import { CLOUD_STILL_MOODS, CLOUD_STILL_POSES, type CloudItem } from '../look/cloud/cloudModel.ts';
import { lookHeights, lookPage, lookRadii, lookType } from '../look/tokens.ts';

const SIZE = 90;
const ITEMS: readonly CloudItem[] = ['cup', 'mail', 'card'];

function Cell({ label, children }: { label: string; children: ReactNode }) {
  const { colours } = useLook();
  return (
    <View style={{ alignItems: 'center', width: SIZE + 8, marginBottom: 12 }}>
      {children}
      <Text style={{ color: colours.inkOnAccent, fontSize: lookType.text.small }}>{label}</Text>
    </View>
  );
}

function Grid() {
  const { colours } = useLook();
  const row = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, backgroundColor: colours.sun, borderRadius: lookRadii.card, padding: 8 };
  const head = { color: colours.ink, fontSize: lookType.text.large, marginVertical: 8 };
  return (
    <>
      <Text style={head}>Moods, sitting</Text>
      <View style={row}>{CLOUD_STILL_MOODS.map((mood) => <Cell key={mood} label={mood}><CloudSlot mood={mood} pose="sit" size={SIZE} ground="sun" /></Cell>)}</View>
      <Text style={head}>Poses, idle</Text>
      <View style={row}>
        {CLOUD_STILL_POSES.filter((p) => p !== 'hold').map((pose) => <Cell key={pose} label={pose}><CloudSlot mood="idle" pose={pose} size={SIZE} ground="sun" /></Cell>)}
        {ITEMS.map((item) => <Cell key={item} label={`hold ${item}`}><CloudSlot mood="idle" pose="hold" item={item} size={SIZE} ground="sun" /></Cell>)}
      </View>
    </>
  );
}

function DarkGround() {
  const { colours } = useLook();
  return (
    <View style={{ backgroundColor: colours.ground, minHeight: SIZE, padding: 8, marginTop: 8 }}>
      <Text style={{ color: colours.ink, fontSize: lookType.text.small }}>Dark ground: no Cloud</Text>
      <CloudSlot mood="idle" size={SIZE} ground="ground" />
    </View>
  );
}

export function LookCloud({ mode, onBack }: { mode: 'light' | 'dark'; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <ModeScope mode={mode}>
      <LookScope look="new">
        <Page insets={insets.top} onBack={onBack}>
          <Grid />
          <ModeScope mode="dark"><DarkGround /></ModeScope>
        </Page>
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
