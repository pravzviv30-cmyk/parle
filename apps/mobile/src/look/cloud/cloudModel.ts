/**
 * Cloud's still, as a pure model (stage 6, S2). CloudSlot draws a react-native-svg
 * port of the stage 4 drawing (handoffs/redesign-2026-12/stage4/project/Cloud.dc.html);
 * S10 swaps in cloud.riv behind the same props. Screens never wait on Rive.
 *
 * Moods and poses are ported per stage (audit L5): S2 ports what S3 draws. A
 * mood or pose not yet ported falls back to `idle` and `sit`, so a host never
 * draws an empty box. Cloud never sits on a dark ground (MIX.md "Cloud", MF;
 * the successor of P7): its #141414 pen line would vanish there.
 *
 * Imports nothing, so it is tested without React Native.
 */

/** The fifteen moods of rive-contract.md. */
export type CloudMood = 'idle' | 'listen' | 'think' | 'encourage' | 'cheer' | 'sleep' | 'wave' | 'wink' | 'curious' | 'proud' | 'oops' | 'show' | 'calm' | 'speak' | 'wow';
/** The eight positions of rive-contract.md. */
export type CloudPose = 'sit' | 'stand' | 'walk' | 'jump' | 'float' | 'perch' | 'peek' | 'hold';
/** What `hold` carries; ignored in other poses. */
export type CloudItem = 'cup' | 'mail' | 'card';
/** What Cloud is drawn on. A host declares it; `room` is the room's own ground. */
export type CloudGround = 'ground' | 'surface' | 'quiet' | 'sun' | 'room';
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

/**
 * Cloud sits on a ground only where its pen line stands off it, 3 to 1
 * (cloudModel.test.ts measures it): every light page ground, and periwinkle
 * everywhere. Dark pages and the room are near black, so only their periwinkle
 * takes Cloud; MP decides the disc M6 draws for Cloud in dark.
 */
export function cloudGroundAllowed(mode: 'light' | 'dark', room: boolean, ground: CloudGround): boolean {
  if (ground === 'sun') return true;
  return mode === 'light' && !room && ground !== 'room';
}

/** The mood and pose to draw, or null when the ground refuses Cloud. */
export function stillFor({ mode, room, ground, mood, pose }: { mode: 'light' | 'dark'; room: boolean; ground: CloudGround; mood: CloudMood; pose: CloudPose }): { mood: CloudMood; pose: CloudPose } | null {
  if (!cloudGroundAllowed(mode, room, ground)) return null;
  return {
    mood: CLOUD_STILL_MOODS.includes(mood) ? mood : 'idle',
    pose: CLOUD_STILL_POSES.includes(pose) ? pose : 'sit',
  };
}

/** Peek: a box of Cloud's width and 70% of that height, clipped, flush on the host's top edge. */
export function peekBox(size: number): { width: number; height: number } {
  return { width: size, height: Math.round(size * 0.7) };
}
