/**
 * Mélange's text styles (stage 6, S2; Gabarito since MF). A style names the
 * face and sets no fontWeight (look/tokens.ts). Text is untracked; headlines
 * track -0.03em, as the boards set them.
 */
import type { TextStyle } from 'react-native';
import { lookFonts, lookType } from '../tokens.ts';

export function lookText() {
  const f = lookFonts;
  const line = (size: number) => Math.round(size * lookType.text.bodyLineHeight);
  return {
    display: (size: number): TextStyle => ({ fontFamily: f.display, fontSize: size, lineHeight: Math.round(size * lookType.display.lineHeight), letterSpacing: f.displayTracking * size }),
    body: (size: number = lookType.text.body): TextStyle => ({ fontFamily: f.text, fontSize: size, lineHeight: line(size), letterSpacing: f.tracking * size }),
    bold: (size: number = lookType.text.body): TextStyle => ({ fontFamily: f.textBold, fontSize: size, lineHeight: line(size), letterSpacing: f.tracking * size }),
    /** ExtraBold text: the link, and words that must carry more than bold (MIX.md .lnk). */
    strong: (size: number = lookType.text.body): TextStyle => ({ fontFamily: f.textStrong, fontSize: size, lineHeight: line(size), letterSpacing: f.tracking * size }),
    caps: (): TextStyle => ({ fontFamily: f.textStrong, fontSize: lookType.text.caps, letterSpacing: lookType.text.capsTracking * lookType.text.caps, textTransform: 'uppercase' }),
    tab: (): TextStyle => ({ fontFamily: f.textBold, fontSize: lookType.text.tab, lineHeight: line(lookType.text.tab), letterSpacing: f.tracking * lookType.text.tab }),
  };
}
