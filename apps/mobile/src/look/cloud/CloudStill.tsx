/**
 * Cloud as a still (stage 6, S2): a react-native-svg port of the stage 4 drawing,
 * handoffs/redesign-2026-12/stage4/project/Cloud.dc.html. Path data is verbatim.
 * No animation: each mood shows its gesture at its peak (CLOUD_STILL_ARMS in
 * cloudModel.ts), each pose its static body offset. S10 swaps in cloud.riv behind the same props.
 *
 * Ported moods: idle, wave, wow, proud, curious, oops, calm, encourage, wink,
 * cheer, speak. Ported poses: sit, stand, walk, peek, perch, hold, float.
 * Unported ones never arrive here (cloudModel.stillFor falls back).
 */
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { CLOUD_STILL_ARMS, type CloudItem, type CloudMood, type CloudPalette, type CloudPose } from './cloudModel.ts';

/** Body offsets from `.lvp-<pose> .lvp-wrap` (origin 400 600). sit, stand, perch and hold sit at rest. */
const WRAP: Partial<Record<CloudPose, string>> = {
  walk: 'rotate(5 400 600)',
  float: 'translate(0 -40) rotate(-10 400 600)',
  peek: 'translate(0 150)',
};

export function CloudStill({ mood, pose, item = 'cup', size, colours: c }: { mood: CloudMood; pose: CloudPose; item?: CloudItem; size: number; colours: CloudPalette }) {
  const [armL, armR] = CLOUD_STILL_ARMS[mood] ?? [0, 0];
  const wrap = WRAP[pose];
  const legs = pose === 'sit' || pose === 'hold';
  const arms = pose !== 'peek' && pose !== 'hold';
  const marks = pose !== 'peek';
  const shadow = pose !== 'perch' && pose !== 'peek';
  const shadowTransform = pose === 'float' ? 'translate(160 299.2) scale(0.6)' : undefined;
  const shadowOpacity = pose === 'float' ? 0.6 : 1;
  return (
    <Svg width={size} height={size} viewBox="0 0 800 800" aria-hidden>
{shadow && (<Ellipse cx="400" cy="748" rx="200" ry="20" fill={c.shadow} transform={shadowTransform} opacity={shadowOpacity} />)}
{marks && mood === 'cheer' && (<G>
<Circle cx="118" cy="196" r="14" fill={c.accent} />
<Circle cx="704" cy="120" r="11" fill={c.limb} />
<Circle cx="404" cy="84" r="12" fill={c.accent} />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M236 108l16 26" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M566 96l-14 28" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M74 560l28-10" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M732 536l-28-8" />
</G>)}{marks && mood === 'wink' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M612 150l24-24M648 196h32M586 118v-30" />
</G>)}{marks && mood === 'curious' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M552 44c0-30 48-30 48 0c0 20-24 22-24 44M576 120v2" />
</G>)}{marks && mood === 'proud' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M330 96l-10-30M404 80v-32M478 96l10-30" />
</G>)}{marks && mood === 'oops' && (<G>
<Path fill={c.accent} d="M632 128c12 18 20 28 20 40a20 20 0 0 1-40 0c0-12 8-22 20-40z" />
</G>)}{marks && mood === 'speak' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M120 250l-40-18" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M108 300h-44" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M120 350l-40 18" />
</G>)}{marks && mood === 'wow' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M250 110l-18-28M404 84v-34M556 108l18-28M110 240l-30-12M700 150l28-14" />
</G>)}{pose === 'walk' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M150 610h-56" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M130 672h-70" />
</G>)}{pose === 'float' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M110 560h-66" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M140 632h-90" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M100 704h-56" />
</G>)}<G transform={wrap}>
<G>
{arms && (<G transform={`rotate(${armL} 228 470)`}>
<Path fill={c.limb} d="M221 521c-5 2-12-2-18-3c-6-1-12-2-18-4c-6-1-12-3-17-5c-6-2-12-4-17-6c-6-3-11-5-17-8c-5-3-11-6-16-9c-5-3-10-7-14-11c-5-4-9-8-14-12c-4-4-8-9-11-14c-4-5-7-10-9-16c-2-6-3-12-3-18c1-6 2-12 4-17c2-6 5-11 9-16c4-4 9-8 14-11c6-2 12-4 18-5c5 0 15 2 16 5c2 3-2 9-6 12c-4 4-12 5-16 9c-4 4-7 11-7 16c0 5 3 13 7 14c4 1 13-3 16-7c3-4 2-12 4-18c1-5 5-14 8-14c3 0 5 10 8 16c2 5 3 12 7 16c4 4 10 6 16 8c6 2 11 4 17 6c6 1 12 2 18 4c6 1 14 0 18 3c3 3 3 11 4 16c0 6-1 13-1 18c1 6 4 12 5 18c1 6 3 12 2 18c-1 5-3 13-7 15z" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M133 381c2 1 6 6 8 9c2 4 1 9 3 14c1 4 4 8 7 11c3 2 8 4 12 6c4 1 8 3 12 4c5 2 9 3 13 4c5 1 9 2 13 3c5 1 9 1 14 2c4 0 11-1 13-1M133 381c0 0-2 1-3 1c-1 0-2 1-3 2c-1 0-2 2-2 2M123 388c1 2 2 9 2 13c-1 4-2 9-4 12c-3 4-8 7-12 7c-3 0-8-4-9-7c-2-3 0-9 2-13c2-3 5-8 9-10c4-2 10-2 12-2M228 520c-3 0-10 1-14 1c-5-1-10-2-14-3c-5-1-10-2-14-3c-5-1-9-3-14-4c-5-1-9-3-14-5c-4-1-8-3-13-5c-4-2-8-4-13-6c-4-2-8-4-12-7c-4-2-8-5-12-7c-4-3-8-6-12-9c-3-3-6-7-10-10c-3-4-6-7-8-11c-3-4-5-9-7-13c-2-4-3-9-4-14c0-4 0-9 0-14c0-5 1-9 3-14c2-4 3-9 6-13c3-3 7-7 11-9c4-3 8-4 13-6c4-1 9-2 14-2c4 0 10 0 14 2c3 3 4 11 5 13" />
</G>)}{arms && (<G transform={`rotate(${armR} 640 380)`}>
<Path fill={c.limb} d="M663 413c-4 0-8-9-11-14c-3-4-5-10-8-16c-2-5-4-11-6-16c-1-6-3-12-5-17c-1-6-5-12-5-17c1-6 5-10 8-16c3-5 6-10 9-15c3-5 6-11 7-16c1-6-1-12-3-18c-1-5-9-13-8-15c1-3 9-2 14 0c5 1 9 9 14 10c5 2 14 3 17 0c4-3 6-11 4-15c-2-4-9-7-15-9c-5-1-12 1-17 1c-6 0-15 3-17 1c-2-2 1-10 5-14c3-4 9-8 14-11c5-2 11-5 17-5c5 0 12 1 17 4c5 2 10 6 14 10c4 4 9 9 12 13c3 5 6 11 8 16c1 6 2 12 2 18c1 6 0 12-1 18c0 6-2 11-3 17c-2 6-3 12-6 17c-2 6-4 11-7 17c-2 5-5 10-7 15c-3 6-6 11-10 16c-3 5-6 10-10 14c-3 5-7 10-11 14c-4 5-8 13-12 13z" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M626 329c1-2 5-7 8-11c2-3 4-7 7-11c2-4 4-8 6-12c2-4 4-8 4-12c0-5-1-9-3-13c-1-4-4-8-6-12c-1-4-2-11-3-13M655 245c-1 0-4 0-5 0c-2 0-4 0-6 0c-1 0-4 0-5 0M656 245c2-1 7-5 11-6c4-1 9 1 13 2c3 2 8 6 9 9c1 3 0 9-3 12c-3 2-9 2-13 1c-4-1-9-4-11-7c-3-2-5-9-6-11M660 418c2-2 7-6 10-9c3-3 6-7 9-11c3-3 6-7 9-10c2-4 5-8 7-12c3-4 5-8 7-12c3-4 5-8 7-12c2-4 4-8 6-12c1-4 3-9 5-13c2-4 3-8 5-13c1-4 2-9 3-13c1-5 1-9 2-14c0-4 1-9 0-13c0-5 0-10-1-14c-1-5-2-9-4-13c-1-5-3-9-6-13c-2-3-6-7-9-10c-3-3-7-6-11-8c-4-2-8-4-13-5c-4-1-9-1-13 0c-5 1-9 2-13 4c-5 2-9 4-12 7c-4 3-8 6-10 10c-1 4 1 11 1 13" />
</G>)}{pose === 'stand' && (<G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M345 560V694h-38" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M345 560V694h-38" />
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M465 560V694h38" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M465 560V694h38" />
</G>)}{pose === 'walk' && (<G>
<G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M360 560L330 680l-34 8" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M360 560L330 680l-34 8" />
</G><G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M455 560L480 690h40" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M455 560L480 690h40" />
</G></G>)}{pose === 'float' && (<G>
<G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M300 540q-70 60-175 40" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M300 540q-70 60-175 40" />
</G><G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M350 575q-60 80-170 75" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M350 575q-60 80-170 75" />
</G></G>)}{pose === 'perch' && (<G>
<G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M345 560q-8 70 0 140" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M345 560q-8 70 0 140" />
</G><G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M455 560q8 70 0 140" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M455 560q8 70 0 140" />
</G></G>)}{legs && (<G>
<Path fill={c.limb} d="M503 676c-6 1-12 0-18-1c-6-1-12-3-18-4c-6-2-12-4-17-5c-6-2-12-3-18-5c-6-1-11-3-17-4c-6-2-12-3-18-5c-6-2-11-3-17-5c-6-1-12-3-18-4c-6-2-11-3-17-5c-6-2-12-3-18-5c-5-2-11-3-17-5c-6-2-11-4-17-6c-6-2-11-4-17-6c-6-3-11-5-17-8c-5-2-11-5-16-8c-5-3-10-6-15-10c-4-4-9-8-12-13c-3-5-5-12-3-17c1-5 7-12 11-14c4-2 10-1 14 2c5 3 7 10 12 14c5 4 10 6 16 9c5 2 11 4 17 4c6 1 12 1 18 1c6-1 12-3 18-3c6 0 12-1 17 1c6 1 11 5 16 8c6 3 10 7 16 10c5 3 10 5 16 8c6 2 11 3 17 5c6 2 12 4 17 6c6 1 12 3 18 4c6 1 12 1 18 1c6 1 12 0 18 0c6 0 12 0 18 0c6 1 12 1 18 3c6 2 11 5 16 8c5 4 10 9 12 14c1 5-1 12-3 17c-3 5-8 10-13 13c-5 3-11 5-17 5z" />
<Path fill={c.limb} d="M517 620c-6 0-12-3-17-4c-6 0-12 0-18 0c-6-1-12 0-18 0c-6-1-12 1-17-1c-6-1-15-3-16-6c-1-3 7-9 11-12c5-4 10-6 15-9c5-3 10-8 15-10c5-2 11-3 16-4c6-2 12-1 18-2c6-1 12-3 17-5c5-3 11-5 15-10c3-4 4-10 7-15c3-5 7-10 12-13c4-2 11-3 17-3c6 1 12 2 17 5c4 3 10 8 12 13c2 5 2 12 0 17c-2 5-7 9-11 14c-4 4-9 8-13 11c-5 4-10 7-15 10c-5 3-10 6-15 9c-5 3-11 6-16 8c-5 3-11 6-16 7z" />
<Path fill={c.limb} d="M335 688c-3 0-5 1-7 0c-3 0-5 0-7 0c-2 0-5-1-7-2c-2 0-4-1-6-3c-2-1-4-2-5-4c-2-2-4-3-5-5c-2-2-3-4-4-6c-1-2-1-4-2-7c0-2 1-4 1-6c1-2 2-5 4-6c1-2 3-4 5-5c1-2 3-4 5-5c2-1 3-3 5-4c2-1 5-2 7-2c2-1 4 0 7 1c2 1 4 1 6 2c3 1 5 1 7 2c2 1 4 1 7 2c2 0 4 1 6 1c3 1 5 1 7 2c2 1 4 1 7 2c2 1 4 1 6 2c3 0 5 1 7 2c2 0 5 1 7 1c2 1 4 1 6 2c3 1 5 1 7 3c2 1 4 3 5 5c0 1-3 3-4 5c-2 1-4 2-6 3c-2 1-5 2-7 3c-2 1-4 1-6 2c-2 1-5 2-7 3c-2 1-4 1-6 2c-2 1-5 2-7 3c-2 1-4 1-6 2c-2 1-5 2-7 2c-2 1-4 2-7 2c-2 0-4 1-6 1z" />
<Path fill={c.limb} d="M426 603c-2 0-5-3-6-4c0-2 1-4 2-6c1-2 4-3 5-5c2-2 3-4 4-5c2-2 3-4 5-6c1-2 2-4 4-6c1-2 3-4 4-5c2-1 4-2 6-2c2 0 5 2 7 3c2 1 4 2 6 3c1 2 4 4 3 6c0 2-3 3-4 5c-2 1-4 3-6 4c-2 1-4 2-6 4c-2 1-4 2-6 3c-2 2-4 3-6 4c-2 1-4 3-6 4c-2 1-4 3-6 3z" />
</G>)}<G>
<Path fill={c.body} d="M399 600c-6 1-12-1-18-3c-5-2-10-6-15-10c-4-4-9-9-11-14c-3-5-2-16-5-17c-3-2-9 7-14 10c-5 2-11 5-17 6c-6 2-12 2-18 2c-6 1-12 1-18 0c-6-1-12-3-17-5c-5-3-10-7-14-11c-5-4-9-9-12-14c-3-5-6-10-8-16c-2-5-3-12-4-17c0-6 3-12 2-18c0-6-4-11-6-17c-1-6-2-12-2-17c0-6 2-13 2-18c0-6-1-9-3-13c-1-5-5-12-5-17c1-5 8-12 8-16c0-4-4-6-8-9c-4-3-10-6-14-10c-5-4-9-9-11-14c-2-6-3-12-3-18c1-6 3-12 6-17c3-5 8-9 13-13c4-4 9-8 14-11c5-3 11-6 16-7c6 0 11 2 17 3c6 2 14 6 17 5c4-1 7-8 5-10c-2-2-13 0-18-2c-5-3-10-6-12-11c-2-5 1-12 3-18c2-5 6-10 10-15c3-4 8-8 13-12c4-4 9-8 14-10c6-3 11-6 17-7c6-1 13-1 18 1c6 1 11 5 15 9c5 4 9 13 11 14c3 1 5-4 6-9c1-4 1-12 2-18c1-6 2-12 5-17c2-5 6-10 11-14c4-4 9-8 15-10c5-2 12-2 18-1c5 2 10 7 14 11c3 5 5 11 7 17c1 6-1 13-1 18c0 4 2 9 2 8c1-2 1-13 4-18c2-5 7-11 12-13c5-3 12-3 17-2c5 1 10 6 15 10c4 4 8 9 12 14c3 4 6 10 8 16c2 5 4 11 4 17c1 6 1 12 0 18c-1 6-5 16-4 17c1 0 7-10 11-14c4-4 9-9 13-13c5-4 10-7 15-10c6-2 12-4 18-4c5 1 11 4 16 7c4 4 7 10 9 15c2 6 2 12 2 18c1 6 0 12-2 18c-1 6-3 12-6 17c-2 5-9 10-12 13c-2 3-5 5-3 5c2 1 12-2 18-2c5 1 11 3 17 5c5 3 11 6 15 9c5 4 10 8 13 13c4 4 8 9 11 15c2 5 4 11 3 17c0 6-2 12-5 17c-3 5-8 10-12 14c-5 3-10 7-16 8c-5 2-16-2-17 0c-2 2 6 9 10 13c4 4 9 8 13 13c4 4 7 10 8 15c2 6 1 13-1 18c-2 5-6 10-11 14c-4 4-9 8-15 10c-5 2-12 2-18 2c-5-1-12-7-16-7c-4 0-5 2-6 7c-2 4 0 12-1 18c-2 5-5 11-9 15c-4 5-9 9-14 12c-5 2-11 4-17 6c-5 1-12 2-18 1c-6 0-12-1-17-2c-6-2-12-7-17-8c-5 0-10 1-14 5c-4 3-7 9-11 14c-4 4-8 9-13 13c-5 3-11 6-16 6z" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M347 561v1M349 241v1M427 202c0 2-1 7-1 10c0 4 0 7 0 10c-1 4-3 8-3 10M246 293c0-3-1-10-1-14c0-5 1-10 2-14c1-4 4-9 6-13c3-3 6-7 9-10c3-4 7-7 11-9c3-3 7-6 11-8c5-2 9-4 14-5c4-1 9-2 13-2c5 0 10 0 14 2c4 1 8 5 12 7c4 2 10 6 12 7M550 340c1-1 3-2 5-3c2-1 4-1 6-1c2 0 5-1 6-1M500 267c2-1 9-3 13-5c4-2 7-5 11-8c3-2 7-4 12-6c4-2 8-3 13-3c4 0 9 1 13 3c4 2 7 5 10 9c2 3 4 8 5 12c1 4 1 9 1 13c1 5 0 10 0 14c-1 4-1 9-2 13c-1 5-4 9-5 13c-2 4-4 11-4 13M231 497c0 1-2 5-2 7c-1 3-1 5-1 8c0 2 0 6 0 8M349 234c1-2 3-9 5-13c1-5 1-10 2-15c2-4 3-9 6-13c2-4 5-8 9-11c4-3 9-6 13-7c5-2 10-2 14-2c5 1 10 2 14 5c4 2 7 7 9 11c3 4 5 11 6 13M567 335c2 0 8 2 13 3c4 2 8 2 12 4c4 2 8 4 12 7c4 2 8 5 11 8c3 3 6 6 9 10c2 4 4 8 6 12c1 4 2 9 2 13c0 5 0 9-1 14c-1 4-3 8-5 12c-3 4-6 7-10 10c-3 3-7 5-11 6c-4 2-11 4-13 4M276 299c-2 0-7-1-10-2c-3-1-6-3-9-4c-4 0-9 0-11 0M490 288c1-1 4-3 5-6c1-2 2-4 3-7c1-2 2-6 2-8M346 570c-2 0-9 0-14 0c-4 1-9 2-14 3c-4 0-9 1-14 1c-4 1-9 1-13 1c-5 0-10-1-14-2c-5-1-9-2-13-5c-4-2-8-4-12-7c-3-3-6-7-10-10c-3-4-7-9-9-10M346 570c1 2 6 7 9 10c3 3 7 6 10 8c4 3 8 6 11 8c4 1 9 3 13 4c5 1 9 1 13 2c5 0 11 0 14 0M233 541c0-1-1-5-1-8c0-2-1-5-2-7c0-2-2-5-2-6M592 438c1 2 4 9 7 13c3 4 7 7 9 12c3 4 5 9 6 14c1 4 1 10 0 15c-1 4-4 9-7 13c-3 4-7 6-11 9c-4 3-10 8-12 9M500 267c0-2-1-9-2-13c0-5 0-9-2-14c-1-4-2-8-4-12c-2-5-4-9-6-13c-3-3-6-7-9-10c-3-3-7-6-11-8c-4-2-9-4-13-4c-5 0-9 2-13 4c-5 1-11 4-13 5M550 523c2 0 8 0 12 0c3 0 7 0 11 0c4 0 9 0 11 0M225 387c-2 0-9 0-13-2c-4-1-8-4-12-7c-3-3-6-7-8-11c-2-4-3-8-4-12c-1-5-1-9 0-14c1-4 2-8 4-12c2-4 5-8 8-11c3-4 6-7 10-10c3-2 7-5 11-7c4-2 8-3 13-5c4-1 10-3 12-3M469 573c-2-1-8-6-13-8c-4-1-10-2-14 1c-4 2-6 8-9 11c-3 4-7 8-10 12c-3 4-6 11-7 13M469 573c2 0 9 0 13 0c5 0 9 0 14-1c4 0 9-1 13-2c5-1 9-2 13-4c4-2 8-4 11-7c4-3 7-7 9-11c1-4 2-9 3-13c2-4 4-10 5-12" />
{mood === 'idle' && (<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M354 353c2 0 8-1 12-2c4 0 8-1 12-2c3-2 7-6 9-7M424 325c2 0 9-2 13-3c4-1 9-2 12-5c3-2 7-8 8-10M439 344c-1 2-5 7-8 10c-3 2-7 4-11 5c-4 2-8 3-12 4c-4 1-10 2-12 2" />)}
<G transform="translate(405 333) rotate(-23.6)">
{mood === 'encourage' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-54 6q14-18 28 0M24 6q14-18 28 0M-6 20q24 26 50 0" />
</G>)}{mood === 'cheer' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-56 4q15-22 30 0M24 4q15-22 30 0" />
<Path strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.limb} d="M-6 20h50q-2 30-25 30t-25-30z" />
</G>)}{mood === 'wave' && (<G>
<Circle cx="-43" cy="0" r="10" fill={c.ink} />
<Circle cx="35" cy="0" r="10" fill={c.ink} />
<Path strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.limb} d="M-2 20h42q-2 24-21 24t-21-24z" />
</G>)}{mood === 'wink' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-56 4q15-20 30 0M-6 22q26 22 50-2" />
<Circle cx="35" cy="0" r="10" fill={c.ink} />
</G>)}{mood === 'curious' && (<G>
<G>
<Circle cx="-40" cy="-4" r="12" fill={c.ink} />
<Circle cx="38" cy="-4" r="12" fill={c.ink} />
</G><Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-56-32h26M24-40q15-10 30 0M6 30q12 8 24 0" />
</G>)}{mood === 'proud' && (<G>
<Circle cx="-70" cy="26" r="13" fill={c.limb} opacity=".4" />
<Circle cx="66" cy="26" r="13" fill={c.limb} opacity=".4" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-56 4q15-20 30 0M24 4q15-20 30 0M-10 22q28 24 56 0" />
</G>)}{mood === 'oops' && (<G>
<Circle cx="-43" cy="2" r="10" fill={c.ink} />
<Circle cx="35" cy="2" r="10" fill={c.ink} />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-58-28q15-9 30 0M22-24h28M-8 28q8-10 16 0t16 0t16 0" />
</G>)}{mood === 'calm' && (<G>
<Circle cx="-41" cy="8" r="9" fill={c.ink} />
<Circle cx="37" cy="8" r="9" fill={c.ink} />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-56-8h28M22-8h28M2 30q14 10 28 0" />
</G>)}{mood === 'speak' && (<G>
<Circle cx="-43" cy="0" r="10" fill={c.ink} />
<Circle cx="35" cy="0" r="10" fill={c.ink} />
<Ellipse strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.limb} cx="18" cy="30" rx="17" ry="13" />
</G>)}{mood === 'wow' && (<G>
<Circle cx="-45" cy="-2" r="14" fill={c.ink} />
<Circle cx="33" cy="-2" r="14" fill={c.ink} />
<Circle cx="-41" cy="-7" r="5" fill={c.body} />
<Circle cx="37" cy="-7" r="5" fill={c.body} />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M-60-32q15-10 30-2M18-34q15-8 30 2" />
<Circle strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.limb} cx="18" cy="34" r="11" />
</G>)}</G></G>{legs && (<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M308 631c-2-1-7-5-12-7c-4-2-9-3-13-5c-5-1-9-3-14-5c-4-2-9-4-13-6c-4-2-9-4-13-6c-4-3-8-5-12-8c-4-3-8-6-11-9c-3-4-6-8-7-13c-1-4-2-9-1-14c1-4 5-9 8-12c3-2 11-4 13-5M308 631c-1 2-6 8-8 12c-3 4-6 7-7 12c-1 4-1 10 0 14c2 4 5 9 9 11c3 4 8 6 12 7c5 1 10 2 14 2c5 0 10-1 15-2c4-1 9-2 13-4c5-1 9-3 14-5c4-1 9-3 13-5c5-1 10-3 13-5c4-2 9-7 11-9M308 631c3 1 10 1 15 2c5 1 10 2 14 4c5 1 10 2 15 3c4 2 9 3 14 4c5 1 9 3 14 4c5 1 10 2 14 4c5 2 11 6 13 7M524 621c1 2 5 7 8 11c2 4 4 9 4 13c0 4 0 9-2 13c-2 4-5 8-8 11c-4 2-8 4-12 5c-5 2-9 2-14 2c-4 0-9 0-13-1c-5 0-9-1-14-2c-4-1-9-2-13-4c-4-1-9-2-13-3c-4-1-9-3-13-4c-5-1-9-2-14-2c-4-1-11-1-13-1M524 621c-3 0-10-1-14-2c-5-1-10-2-14-3c-5 0-10 0-15 0c-5 0-9 0-14 0c-5 0-10 0-14 0c-5 0-10 0-15-2c-4-1-9-6-11-7M584 523c2 1 7 6 10 9c3 3 7 6 9 10c1 4 2 9 1 13c0 4-2 9-4 13c-2 4-5 7-8 10c-4 3-7 6-11 9c-4 2-7 5-11 7c-4 3-8 5-12 7c-4 2-8 4-12 7c-4 2-8 3-12 6c-3 2-9 6-10 7M427 607c2-1 7-6 10-9c4-3 8-5 12-7c4-3 9-5 12-7c3-3 7-9 8-11M427 607c-1 0-3 0-5-1c-1-1-3-2-3-3" />)}
{pose === 'peek' && (<G>
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M268 430v-44" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M268 430v-44" />
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M540 430v-44" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M540 430v-44" />
</G>)}{pose === 'hold' && (<G>
{item === 'cup' && (<G>
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M454 482q32 0 32 22t-32 22" />
<Path strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.body} d="M362 468h92v38q0 44-46 44t-46-44z" />
<Path fill={c.accent} d="M408 492c-5-9-18-2-11 7l11 11l11-11c7-9-6-16-11-7z" />
</G>)}{item === 'mail' && (<G>
<Rect strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.body} x="346" y="462" width="124" height="86" rx="12" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.accent} d="M356 474l52 36l52-36" />
</G>)}{item === 'card' && (<G>
<Rect strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} fill={c.accent} x="356" y="452" width="104" height="104" rx="14" transform="rotate(-6 408 504)" />
<Path fill="none" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" stroke={c.body} d="M384 506l16 16l30-34" />
</G>)}<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M222 470q20 96 122 84" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M222 470q20 96 122 84" />
<Ellipse fill="none" strokeWidth={9} stroke={c.ink} cx="342" cy="553" rx="8" ry="6" />
<Path fill="none" strokeWidth={70} strokeLinecap="round" strokeLinejoin="round" stroke={c.ink} d="M598 470q-20 96-122 84" />
<Path fill="none" strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" stroke={c.limb} d="M598 470q-20 96-122 84" />
<Ellipse fill="none" strokeWidth={9} stroke={c.ink} cx="478" cy="553" rx="8" ry="6" />
</G>)}</G></G>
    </Svg>
  );
}
