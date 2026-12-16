/**
 * The badges sheet's body in the new look (stage 6 S6, Keepsakes): the run,
 * the badges earned, the next three, Cloud peeking. `badgesSheetModel.ts`
 * decides; the words are `game/progressView.ts`'s. The badge keeps its medal
 * (P2). A run of nought is not drawn; the weekly line stands in.
 */
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useLook } from '../../main/bTheme.tsx';
import { useGame } from '../../game/GameProvider.tsx';
import { Medal } from '../../game/art/Medal.tsx';
import { GAME_COPY } from '../../game/copy.ts';
import { badgeShelfView, streakSummaryView, type BadgeView } from '../../game/progressView.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { FlameMark } from '../marks/Marks.tsx';
import { Card } from '../parts/Card.tsx';
import { lookText } from '../parts/text.ts';
import { badgesSheet, type BadgesSheet } from './badgesSheetModel.ts';

export function BadgesSheetBody({ weekLine }: { weekLine: string | null }) {
  const view = useGame().view;
  const nav = useNavigation<{ navigate: (screen: string) => void }>();
  const sheet = badgesSheet({ shelf: badgeShelfView(view === null ? null : view.badges), streak: streakSummaryView(view) });
  return <BadgesSheetView sheet={sheet} weekLine={weekLine} openStreak={() => nav.navigate('Streak')} />;
}

export function BadgesSheetView({ sheet, weekLine, openStreak }: { sheet: BadgesSheet; weekLine: string | null; openStreak: () => void }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const tile = (b: BadgeView) => <View key={b.id} accessible accessibilityLabel={b.label} style={{ flexBasis: '30%', flexGrow: 1, alignItems: 'center', gap: 4 }}>
    <View aria-hidden><Medal size={48} state={b.medal} /></View>
    <Text style={[t.bold(13), { color: c.ink, textAlign: 'center' }]}>{b.title}</Text>
    <Text style={[t.body(12), { color: c.muted, textAlign: 'center' }]}>{b.line}</Text>
    {b.when !== null ? <Text style={[t.body(12), { color: c.muted, textAlign: 'center' }]}>{b.when}</Text> : null}
  </View>;
  return <View style={{ gap: 12 }}>
    {sheet.streak ? <Card label={sheet.streak.label} onPress={openStreak}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View aria-hidden><FlameMark size={28} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[t.bold(16), { color: c.ink }]}>{sheet.streak.words}</Text>
          {sheet.streak.longest ? <Text style={[t.body(13), { color: c.muted }]}>{sheet.streak.longest}</Text> : null}
        </View>
      </View>
      {weekLine ? <Text style={[t.body(13), { color: c.ink }]}>{weekLine}</Text> : null}
    </Card> : weekLine ? <Text style={[t.body(14), { color: c.ink }]}>{weekLine}</Text> : null}
    {sheet.state === 'ready' ? <>
      {sheet.empty ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View aria-hidden><CloudSlot mood={sheet.cloud.mood} pose={sheet.cloud.pose} size={64} ground="ground" /></View>
        <Text style={[t.body(15), { color: c.ink, flex: 1 }]}>{sheet.empty}</Text>
      </View> : null}
      {sheet.earned.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{sheet.earned.map(tile)}</View> : null}
      {sheet.next.length > 0 ? <>
        <Text accessibilityRole="header" style={[t.caps(), { color: c.muted }]}>{GAME_COPY.progress.nextUp}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{sheet.next.map(tile)}</View>
      </> : null}
    </> : null}
  </View>;
}
