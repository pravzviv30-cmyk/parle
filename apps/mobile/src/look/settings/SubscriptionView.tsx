/**
 * Subscription in the new look (stage 6 S7b; Account board). A shared child
 * page with a plain back (P6, N3). The container `settings/useSubscriptionLookData.ts`
 * reads and asks the store; `subscriptionLookModel.ts` decides; this draws.
 * Unknown is never Free; "Try again" is the one filled button there (P1).
 */
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useLook } from '../../main/bTheme.tsx';
import { useSubscriptionLookData } from '../../settings/useSubscriptionLookData.ts';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card } from '../parts/Card.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { Note } from '../parts/Note.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { subscriptionLook, type SubscriptionAct, type SubscriptionLook } from './subscriptionLookModel.ts';

type Nav = { goBack: () => void; canGoBack: () => boolean; navigate: (screen: string, params?: object) => void };

export function SubscriptionView() {
  const nav = useNavigation<Nav>();
  const data = useSubscriptionLookData();
  const act = (a: SubscriptionAct) => {
    if (a === 'retry') data.retry();
    else if (a === 'manage') data.manage();
    else if (a === 'restore') data.restore();
    else nav.navigate('Wall', { entry: 'settings' });
  };
  return <SubscriptionBody state={subscriptionLook(data.input)} onBack={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('Settings'))} onAct={act} />;
}

/** Subscription drawn from its model: no navigator, no store. */
export function SubscriptionBody({ state, onBack, onAct }: { state: SubscriptionLook; onBack: () => void; onAct: (a: SubscriptionAct) => void }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const primary = state.primary;
  return <Page header={<ScreenHeader title={state.title} onBack={onBack} />}
    primary={primary ? { label: primary.label, onPress: () => onAct(primary.act) } : undefined}>
    {state.cloud ? <View style={{ alignItems: 'center' }}>
      <CloudSlot mood={state.cloud.mood} pose={state.cloud.pose} item={state.cloud.item} ground="ground" size={140} />
    </View> : null}
    {state.blocks ? <View style={{ gap: 8 }} accessibilityLabel={state.body ?? undefined}>
      <Skeleton height={32} width="40%" /><Skeleton height={72} /><Skeleton height={120} />
    </View> : null}
    {state.heading ? <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[t.display(28), { color: c.ink }]}>{state.heading}</Text> : null}
    {state.body && !state.blocks ? <Text style={[t.body(16), { color: c.muted }]}>{state.body}</Text> : null}
    {state.band ? <Card>
      <Text style={[t.bold(16), { color: c.ink }]}>{state.band}</Text>
      {state.period ? <Text style={[t.body(14), { color: c.muted }]}>{state.period}</Text> : null}
    </Card> : null}
    {state.renewal ? <Card list><ListRow first title={state.renewal.key} detail={state.renewal.value} /></Card> : null}
    {state.storeLine ? <Note>{state.storeLine}</Note> : null}
    {state.blocks ? null : <Card list>
      {state.rows.map((row, i) => <ListRow key={row.act} first={i === 0} title={row.label} onPress={() => onAct(row.act)} />)}
    </Card>}
    {state.footer ? <Text style={[t.body(13), { color: c.muted }]}>{state.footer}</Text> : null}
  </Page>;
}
