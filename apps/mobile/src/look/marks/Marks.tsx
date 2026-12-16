/**
 * Luvani's marks for the redesign (stage 6, S2), ported from the symbols
 * in handoffs/redesign-2026-12/stage4/project/Main.dc.html. These are Claude's
 * drawings, awaiting the illustrator's OK before release.
 *
 * Classes map to colours as theme.css does: .ic-ln and .ic-dot take iconLine,
 * .ic-p the surface, .ic-a the second accent, .ic-s the sun, .ic-c the action
 * colour, .ic-mk speakMark. `off` is an inactive tab (.off): muted lines, fills
 * cleared. `colour` draws the lines in one colour, for a mark on a fill the
 * theme's lines would sink into (the chosen option's tick, MF). Marks are
 * decorative; the control that holds one carries the label.
 */
import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useLook } from '../../main/bTheme.tsx';
import { lookLines } from '../tokens.ts';

export type MarkProps = { size: number; off?: boolean; colour?: string };
type Paint = { ln: string; mk: string; p: string; a: string; s: string; c: string };
const line = { strokeWidth: lookLines.icon, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function usePaint(off?: boolean, colour?: string): Paint {
  const { colours: c } = useLook();
  if (off) return { ln: c.muted, mk: c.muted, p: 'transparent', a: 'transparent', s: 'transparent', c: 'transparent' };
  return { ln: colour ?? c.iconLine, mk: c.speakMark, p: c.surface, a: c.second, s: c.sun, c: c.action };
}

function mark(draw: (k: Paint) => ReactNode) {
  return function Mark({ size, off, colour }: MarkProps) {
    const k = usePaint(off, colour);
    return <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>{draw(k)}</Svg>;
  };
}

const ln = (k: Paint) => ({ ...line, fill: 'none', stroke: k.ln });
const filled = (k: Paint, fill: string) => ({ ...line, fill, stroke: k.ln });

export const TodayMark = mark((k) => <>
  <Path {...ln(k)} d="M31 3v3M42 8l-2 2M45 19h-3" />
  <Circle {...filled(k, k.s)} cx={31} cy={17} r={8} />
  <Path {...filled(k, k.p)} d="M12 40c-5 0-8-3-8-7c0-4 3-7 7-7c1-5 5-8 10-8c5 0 9 3 10 7c5 0 9 3 9 8c0 4-3 7-8 7z" />
</>);
export const ExploreMark = mark((k) => <>
  <Circle {...filled(k, k.p)} cx={24} cy={24} r={19} />
  <Path {...filled(k, k.a)} d="M32 16l-4 12l-12 4l4-12z" />
</>);
export const SpeakMark = mark((k) => <>
  <Path {...filled(k, k.c)} d="M10 7h28a6 6 0 0 1 6 6v17a6 6 0 0 1-6 6H24l-9 8v-8h-5a6 6 0 0 1-6-6V13a6 6 0 0 1 6-6z" />
  <Path {...line} fill="none" stroke={k.mk} d="M16 19v5M24 16v11M32 19v5" />
</>);
export const PracticeMark = mark((k) => <>
  <Rect {...filled(k, k.s)} x={15} y={5} width={26} height={33} rx={6} transform="rotate(9 28 21)" />
  <Rect {...filled(k, k.p)} x={6} y={10} width={26} height={33} rx={6} />
  <Path {...ln(k)} d="M13 27l5 5l8-10" />
</>);
export const JourneyMark = mark((k) => <>
  <Path {...ln(k)} d="M10 43c0-9 27-6 27-16c0-8-19-5-19-13M18 14V4" />
  <Path {...filled(k, k.a)} d="M18 4l14 4l-14 6z" />
  <Circle {...filled(k, k.s)} cx={10} cy={42} r={4} />
</>);
export const FlameMark = mark((k) => <>
  <Path {...filled(k, k.a)} d="M24 4c1 9 13 13 13 25a13 13 0 0 1-26 0c0-5 2-9 5-12c1 4 3 6 5 6c1-6 0-13 3-19z" />
  <Path {...filled(k, k.s)} d="M24 41c-3 0-5-2-5-5c0-4 3-5 5-9c2 4 5 5 5 9c0 3-2 5-5 5z" />
</>);
export const SavedMark = mark((k) => <>
  <Path {...filled(k, k.s)} d="M13 5h22a4 4 0 0 1 4 4v35L24 33L9 44V9a4 4 0 0 1 4-4z" />
  <Path {...ln(k)} d="M17 15h14M17 23h8" />
</>);
export const MicMark = mark((k) => <>
  <Path {...filled(k, k.a)} d="M24 4a7 7 0 0 1 7 7v10a7 7 0 0 1-14 0V11a7 7 0 0 1 7-7z" />
  <Path {...ln(k)} d="M11 21a13 13 0 0 0 26 0M24 34v9M17 43h14" />
</>);
export const BackMark = mark((k) => <Path {...ln(k)} d="M29 10L15 24l14 14" />);
export const GoMark = mark((k) => <Path {...ln(k)} d="M19 10l14 14l-14 14" />);
export const CloseMark = mark((k) => <Path {...ln(k)} d="M12 12l24 24M36 12L12 36" />);
export const OkMark = mark((k) => <Path {...ln(k)} d="M9 25l10 10l20-22" />);
export const MoreMark = mark((k) => <>
  <Circle fill={k.ln} cx={10} cy={24} r={4} />
  <Circle fill={k.ln} cx={24} cy={24} r={4} />
  <Circle fill={k.ln} cx={38} cy={24} r={4} />
</>);
export const AlertMark = mark((k) => <>
  <Circle {...ln(k)} cx={24} cy={24} r={19} />
  <Path {...ln(k)} d="M24 14v12M24 34v.5" />
</>);
export const EyeMark = mark((k) => <>
  <Path {...ln(k)} d="M4 24c5-9 12-13 20-13s15 4 20 13c-5 9-12 13-20 13S9 33 4 24z" />
  <Circle {...ln(k)} cx={24} cy={24} r={6} />
</>);
export const MailMark = mark((k) => <>
  <Rect {...ln(k)} x={5} y={10} width={38} height={28} rx={6} />
  <Path {...ln(k)} d="M8 15l16 12l16-12" />
</>);
