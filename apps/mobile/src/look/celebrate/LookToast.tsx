/**
 * The phrase-saved toast in the new look (stage 6 S6, Sheets 8a): the shared
 * Toast part with Cloud, wink sit at 40, in the pill, above a pinned footer.
 * Its sound and haptic keep the old toast's timeline. Which saves fire it is
 * unchanged (`review/phraseSaved.ts`).
 */
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { fireBeat, fireStill } from '../../celebrate/effects.ts';
import type { ToastItem } from '../../celebrate/queue.ts';
import { TIMELINES, playsStill } from '../../celebrate/timelines.ts';
import { useLatch, useTimeline } from '../../celebrate/useTimeline.ts';
import { GAME_COPY } from '../../game/copy.ts';
import { useReduceMotion } from '../../motion.ts';
import { useAnswered } from '../../motion/landing.ts';
import { Toast } from '../parts/Toast.tsx';
import { TOAST_LOOK } from './celebrateModel.ts';

export function LookToast({ item, onDone }: { item: ToastItem; onDone: (id: string) => void }) {
  const answered = useAnswered(useReduceMotion(true));
  const still = useLatch(answered === true);
  useTimeline(TIMELINES.toast, {
    ready: answered !== null, final: still, still: playsStill({ reduced: still, stopped: false }),
    onCue: fireBeat, onStill: () => fireStill(TIMELINES.toast), onEnd: () => {},
  });
  return <ToastPill onDone={() => onDone(item.id)} />;
}

export function ToastPill({ onDone }: { onDone: () => void }) {
  return <Toast message={GAME_COPY.phraseSaved} onDone={onDone} overFooter={TOAST_LOOK.overFooter}
    leading={<CloudSlot mood={TOAST_LOOK.mood} pose={TOAST_LOOK.pose} size={TOAST_LOOK.size} ground="surface" />} />;
}
