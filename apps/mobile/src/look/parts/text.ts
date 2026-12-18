/**
 * Mélange's text styles (stage 6, S2; Gabarito since MF). A style names the
 * face and sets no fontWeight (look/tokens.ts). Text is untracked; headlines
 * track -0.03em, as the boards set them.
 *
 * A style names its size as a step of the frozen scale (lookType): `large`,
 * `body` or `small` for text, `title1` to `title3` for headlines. A bare number
 * is the older views' form, kept until their stages move them; the parts and
 * every new view name a step (partsContract.test.ts, DESIGN.md Mélange).
 */
import type { TextStyle } from 'react-native';
import { lookFonts, lookType } from '../tokens.ts';

/** A step of the text scale. */
export type LookTextStep = 'large' | 'body' | 'small';
/** A step of the headline scale. */
export type LookDisplayStep = Exclude<keyof typeof lookType.display, 'lineHeight'>;

export function lookText() {
  const f = lookFonts;
  const line = (size: number) => Math.round(size * lookType.text.bodyLineHeight);
  const text = (step: LookTextStep | number) => (typeof step === 'number' ? step : lookType.text[step]);
  const face = (fontFamily: string) => (step: LookTextStep | number = 'body'): TextStyle => {
    const size = text(step);
    return { fontFamily, fontSize: size, lineHeight: line(size), letterSpacing: f.tracking * size };
  };
  return {
    display: (step: LookDisplayStep | number): TextStyle => {
      const size = typeof step === 'number' ? step : lookType.display[step];
      return { fontFamily: f.display, fontSize: size, lineHeight: Math.round(size * lookType.display.lineHeight), letterSpacing: f.displayTracking * size };
    },
    body: face(f.text),
    bold: face(f.textBold),
    /** ExtraBold text: the link, and words that must carry more than bold (MIX.md .lnk). */
    strong: face(f.textStrong),
    caps: (): TextStyle => ({ fontFamily: f.textStrong, fontSize: lookType.text.caps, letterSpacing: lookType.text.capsTracking * lookType.text.caps, textTransform: 'uppercase' }),
    tab: (): TextStyle => ({ fontFamily: f.textBold, fontSize: lookType.text.tab, lineHeight: line(lookType.text.tab), letterSpacing: f.tracking * lookType.text.tab }),
  };
}
