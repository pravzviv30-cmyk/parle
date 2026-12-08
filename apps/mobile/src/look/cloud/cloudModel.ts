/**
 * Cloud's still, as a pure model (stage 6, S2). CloudSlot draws a react-native-svg
 * port of the stage 4 drawing (handoffs/redesign-2026-12/stage4/project/Cloud.dc.html);
 * S10 swaps in cloud.riv behind the same props. Screens never wait on Rive.
 *
 * Moods and poses are ported per stage (audit L5): S2 ports what S3 draws. A
 * mood or pose not yet ported falls back to `idle` and `sit`, so a host never
 * draws an empty box. P7: in Corail, Cloud never sits on the coral action ground.
 *
 * Imports only the palette, so it is tested without React Native.
 */
import { cloudColours } from '../../palette.ts';
import type { LookTheme } from '../tokens.ts';

/** The fifteen moods of rive-contract.md. */
export type CloudMood = 'idle' | 'listen' | 'think' | 'encourage' | 'cheer' | 'sleep' | 'wave' | 'wink' | 'curious' | 'proud' | 'oops' | 'show' | 'calm' | 'speak' | 'wow';
/** The eight positions of rive-contract.md. */
export type CloudPose = 'sit' | 'stand' | 'walk' | 'jump' | 'float' | 'perch' | 'peek' | 'hold';
/** What `hold` carries; ignored in other poses. */
export type CloudItem = 'cup' | 'mail' | 'card';
/** What Cloud is drawn on. A host declares it; `action` is the one filled colour. */
export type CloudGround = 'ground' | 'surface' | 'quiet' | 'sun' | 'action' | 'room';
/** Which of Cloud's colour sets: light screens, the room and dark, or the splash sky. */
export type CloudPlace = 'screen' | 'dark' | 'splash';
export type CloudPalette = { readonly body: string; readonly limb: string; readonly ink: string; readonly accent: string; readonly shadow: string };

/** Ported in CloudStill.tsx. S3's set; later stages add their own. */
export const CLOUD_STILL_MOODS: readonly CloudMood[] = ['idle', 'wave', 'wow', 'proud', 'curious', 'oops', 'calm', 'encourage', 'wink', 'cheer', 'speak'];
export const CLOUD_STILL_POSES: readonly CloudPose[] = ['sit', 'stand', 'walk', 'peek', 'perch', 'hold', 'float'];

/**
 * Each mood's resting arms (left, right) in degrees about the shoulders (228 470,
 * 640 380). A still has no motion, so it shows each gesture at its peak: the
 * drawing's static transform where it has one, else the keyframe that carries
 * the gesture (Cloud.dc.html: lvc-hello, lvc-upL/R, lvc-shL/R, lvc-shakeL/R,
 * lvc-gest). Idle's sway rests at 0.
 */
export const CLOUD_STILL_ARMS: Partial<Record<CloudMood, readonly [number, number]>> = {
  wave: [6, -20],
  wink: [0, -8],
  curious: [12, 0],
  proud: [-10, 12],
  calm: [-6, 14],
  encourage: [11, 0],
  cheer: [24, -16],
  oops: [12, -8],
  wow: [26, -18],
  speak: [16, 0],
};

/** P7: Corail's coral would hide Cloud's coral limbs. Citron's blue does not. */
export function cloudGroundAllowed(theme: LookTheme, ground: CloudGround): boolean {
  return !(theme === 'corail' && ground === 'action');
}

/** The mood and pose to draw, or null when the ground refuses Cloud. */
export function stillFor({ theme, ground, mood, pose }: { theme: LookTheme; ground: CloudGround; mood: CloudMood; pose: CloudPose }): { mood: CloudMood; pose: CloudPose } | null {
  if (!cloudGroundAllowed(theme, ground)) return null;
  return {
    mood: CLOUD_STILL_MOODS.includes(mood) ? mood : 'idle',
    pose: CLOUD_STILL_POSES.includes(pose) ? pose : 'sit',
  };
}

/** Light screens wear the screen set; the room and dark the dark set; only the light splash its own. */
export function cloudPlace(mode: 'light' | 'dark', splash: boolean): CloudPlace {
  if (mode === 'dark') return 'dark';
  return splash ? 'splash' : 'screen';
}

export function cloudColoursFor(theme: LookTheme, place: CloudPlace): CloudPalette {
  return cloudColours[theme][place];
}

/** Peek: a box of Cloud's width and 70% of that height, clipped, flush on the host's top edge. */
export function peekBox(size: number): { width: number; height: number } {
  return { width: size, height: Math.round(size * 0.7) };
}
