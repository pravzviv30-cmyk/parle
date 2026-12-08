/**
 * Each theme's text styles (stage 6, S2). A style names the face and sets no
 * fontWeight (look/tokens.ts). Tracking is per theme, in em.
 */
import type { TextStyle } from 'react-native';
import { lookFonts, lookType, type LookTheme } from '../tokens.ts';

export function lookText(theme: LookTheme) {
  const f = lookFonts[theme];
  const tracking = (size: number) => f.tracking * size;
  const line = (size: number) => Math.round(size * lookType.text.bodyLineHeight);
  return {
    display: (size: number): TextStyle => ({ fontFamily: f.display, fontSize: size, lineHeight: Math.round(size * lookType.display.lineHeight), letterSpacing: tracking(size) }),
    body: (size: number = lookType.text.body): TextStyle => ({ fontFamily: f.text, fontSize: size, lineHeight: line(size), letterSpacing: tracking(size) }),
    bold: (size: number = lookType.text.body): TextStyle => ({ fontFamily: f.textBold, fontSize: size, lineHeight: line(size), letterSpacing: tracking(size) }),
    caps: (): TextStyle => ({ fontFamily: f.textStrong, fontSize: lookType.text.caps, letterSpacing: lookType.text.capsTracking * lookType.text.caps, textTransform: 'uppercase' }),
    tab: (): TextStyle => ({ fontFamily: f.textBold, fontSize: lookType.text.tab, lineHeight: line(lookType.text.tab), letterSpacing: tracking(lookType.text.tab) }),
  };
}
