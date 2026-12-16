/**
 * The four takeovers in the new look (stage 6 S6, Streak batch 6a): one idea
 * on the sun (P7), Cloud per moment, one filled Continue. It never dismisses
 * itself. Words are `celebrate/cardView.ts`'s; the sounds, haptics and the
 * final-frame report keep the old takeover's timeline, so the queue
 * (`TAKEOVER_ORDER`, holds, seen marks) behaves as before. Under Reduce Motion
 * the card is drawn still at once (`takeoverLook`).
 */
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Modal, Text, View } from 'react-native';
import { cardView } from '../../celebrate/cardView.ts';
import { fireBeat, fireStill, stopEffects } from '../../celebrate/effects.ts';
import type { TakeoverCard } from '../../celebrate/queue.ts';
import { TIMELINES, playsStill, takeoverTimeline } from '../../celebrate/timelines.ts';
import { useScreenReader } from '../../celebrate/useScreenReader.ts';
import { useLatch, useTimeline } from '../../celebrate/useTimeline.ts';
import { GAME_COPY } from '../../game/copy.ts';
import { Medal } from '../../game/art/index.ts';
import { useLook } from '../../main/bTheme.tsx';
import { useReduceMotion } from '../../motion.ts';
import { useAnswered } from '../../motion/landing.ts';
import { INPUT_READY_MS } from '../../motion/tokens.ts';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { Card } from '../parts/Card.tsx';
import { Page } from '../parts/Page.tsx';
import { lookText } from '../parts/text.ts';
import { takeoverLook } from './celebrateModel.ts';

export function LookTakeover({ card, paused, onFinal, onContinue }: {
  card: TakeoverCard; paused: boolean; onFinal: (id: string) => void; onContinue: (id: string) => void;
}) {
  const view = useMemo(() => cardView(card), [card]);
  const answered = useAnswered(useReduceMotion(true));
  const reduced = answered === true;
  const reader = useScreenReader();
  const final = useLatch(reduced || paused);
  useEffect(() => { if (paused) stopEffects(); }, [paused]);
  const timeline = TIMELINES[takeoverTimeline(view)];
  useTimeline(timeline, {
    ready: answered !== null, final, still: playsStill({ reduced, stopped: paused }),
    onCue: fireBeat, onStill: () => fireStill(timeline), onEnd: () => onFinal(card.id),
  });
  const [waited, setWaited] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setWaited(true), INPUT_READY_MS); return () => clearTimeout(timer); }, []);
  useEffect(() => { AccessibilityInfo.announceForAccessibility(view.announce); }, [view.announce]);
  const ready = final || reader === true || waited;
  const look = takeoverLook(card.type, reduced);
  if (look === null) return null;
  return <Modal visible transparent={false} animationType={look.entrance === 'fade' ? 'fade' : 'none'} statusBarTranslucent
    onRequestClose={() => { if (ready) { stopEffects(); onContinue(card.id); } }} supportedOrientations={['portrait']}>
    <TakeoverBody card={card} onContinue={() => { if (!ready) return; stopEffects(); onContinue(card.id); }} />
  </Modal>;
}

/** The card itself, still, so a preview can show it. */
export function TakeoverBody({ card, onContinue }: { card: TakeoverCard; onContinue: () => void }) {
  const { theme, colours: c } = useLook();
  const t = lookText(theme);
  const view = useMemo(() => cardView(card), [card]);
  const look = takeoverLook(card.type, true);
  if (look === null) return null;
  const cloud = <CloudSlot mood={look.cloud.mood} pose={look.cloud.pose} item={look.cloud.item} host={look.cloud.pose === 'perch' ? 'perch' : 'free'} size={look.medal ? 96 : 180} ground={look.medal ? 'surface' : look.ground} />;
  return <Page primary={{ label: GAME_COPY.continue, onPress: onContinue }}>
    <View accessibilityViewIsModal>
      <Card sun>
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
          {look.medal ? <Card>
            <View style={{ alignItems: 'center' }}>
              {cloud}
              <View aria-hidden style={{ flexDirection: 'row', gap: 8 }}>{view.badges.map((b) => <Medal key={b.id} size={view.badges.length > 1 ? 72 : 110} />)}</View>
            </View>
          </Card> : cloud}
          {view.hero ? <View aria-hidden style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Text style={[t.display(64), { color: c.inkOnAccent }]}>{view.hero.value}</Text>
            <Text style={[t.bold(18), { color: c.inkOnAccent, paddingBottom: 10 }]}>{view.hero.unit}</Text>
          </View> : null}
          <Text accessibilityRole="header" accessibilityLabel={view.announce} style={[t.display(28), { color: c.inkOnAccent, textAlign: 'center' }]}>{view.title}</Text>
          {view.lines.map((line, n) => <Text key={`${n}:${line}`} style={[t.body(16), { color: c.inkOnAccent, textAlign: 'center' }]}>{line}</Text>)}
          {view.rows.length > 0 ? <View style={{ gap: 2, marginTop: 8 }}>
            <Text style={[t.bold(15), { color: c.inkOnAccent, textAlign: 'center' }]}>{GAME_COPY.endCard.alsoToday}</Text>
            {view.rows.map((row, n) => <Text key={`${n}:${row}`} style={[t.body(15), { color: c.inkOnAccent, textAlign: 'center' }]}>{row}</Text>)}
          </View> : null}
        </View>
      </Card>
    </View>
  </Page>;
}
