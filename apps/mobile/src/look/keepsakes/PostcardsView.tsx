/**
 * Postcards in the new look (stage 6 S6, batch 6b). The container is
 * `progress/usePostcardsLookData.ts`; `postcardsModel.ts` decides the state,
 * Cloud and the one filled button. This file is layout.
 */
import { Text, View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { Illustration } from '../../art/flat/Illustration.tsx';
import { usePostcardsLookData, type PostcardsLookData } from '../../progress/usePostcardsLookData.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { LinkButton } from '../parts/Buttons.tsx';
import { Card } from '../parts/Card.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { ListRow } from '../parts/ListRow.tsx';
import { Note } from '../parts/Note.tsx';
import { Page } from '../parts/Page.tsx';
import { Skeleton } from '../parts/Skeleton.tsx';
import { lookText } from '../parts/text.ts';
import { lookRadii } from '../tokens.ts';
import { POSTCARDS_COPY as W, postcardsScreen } from './postcardsModel.ts';

export function PostcardsView() {
  return <PostcardsBody data={usePostcardsLookData()} />;
}

export function PostcardsBody({ data }: { data: PostcardsLookData }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const s = postcardsScreen({ read: data.read, cards: data.cards });
  const a = data.actions;
  const header = <ScreenHeader title={W.title} onBack={a.back} />;
  const cloud = (ground: 'ground' | 'surface') => s.cloud ? <View aria-hidden style={{ alignItems: 'center' }}><CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} size={120} ground={ground} /></View> : null;
  const primary = s.primary === 'retry' ? { label: W.retry, onPress: a.retry } : s.primary === 'choose' ? { label: W.choose, onPress: a.choose } : undefined;

  if (s.state === 'loading') {
    return <Page header={header}><View accessible accessibilityLabel="Loading" style={{ gap: 12 }}><Skeleton height={260} /><Skeleton height={60} /><Skeleton height={60} /></View></Page>;
  }
  if (s.state === 'failed') {
    return <Page header={header} primary={primary}>{cloud('ground')}<Note bad>{W.unread}</Note></Page>;
  }
  if (s.state === 'none') {
    return <Page header={header} primary={primary}>
      {cloud('ground')}
      <View style={{ borderRadius: lookRadii.card[theme], borderWidth: 2, borderStyle: 'dashed', borderColor: c.quiet, padding: 18, minHeight: 160, justifyContent: 'center' }}>
        <Text style={[t.body(15), { color: c.ink, textAlign: 'center' }]}>{W.empty}</Text>
      </View>
    </Page>;
  }
  const newest = s.newest!;
  return <Page header={header}>
    <Card>
      {cloud('surface')}
      <View aria-hidden style={{ alignSelf: 'center' }}><Illustration name={newest.art} /></View>
      <Text accessibilityRole="header" style={[t.bold(18), { color: c.ink }]}>{newest.title}</Text>
      <Text style={[t.body(15), { color: c.ink }]}>{newest.line}</Text>
      <Text style={[t.body(13), { color: c.muted }]}>{W.earnedBy}</Text>
      <LinkButton label={W.details} onPress={() => a.details(newest.id)} />
    </Card>
    {s.older.length > 0 ? <Card list>{s.older.map((card, n) => <ListRow key={card.id} first={n === 0} title={card.title} detail={card.line} onPress={() => a.details(card.id)} />)}</Card> : null}
  </Page>;
}
