/** A card and the lead card (theme.css .card, .lead, .co .lead). */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookRadii } from '../tokens.ts';
import { FilledButton } from './Buttons.tsx';
import { usePagePrimary } from './Page.tsx';
import { leadButton } from './partModel.ts';

export function Card({ children, quiet, list }: { children: ReactNode; /** theme.css .card in the quiet colour */ quiet?: boolean; /** .ls: rows inside */ list?: boolean }) {
  const { theme, colours: c } = useLook();
  return <View style={{ backgroundColor: quiet ? c.quiet : c.surface, borderRadius: lookRadii.card[theme],
    paddingVertical: list ? 2 : 16, paddingHorizontal: list ? 16 : 18 }}>{children}</View>;
}

/**
 * The lead card: sun in Citron, the action colour in Corail. It places the
 * page's primary (Page primaryIn="lead") and never takes an action of its own.
 */
export function LeadCard({ children }: { children: ReactNode }) {
  const { theme, mode, colours: c } = useLook();
  const primary = usePagePrimary();
  const { lead, fill, ink } = leadButton(theme, mode, c);
  return <View style={{ backgroundColor: lead, borderRadius: lookRadii.lead[theme],
    paddingTop: 18, paddingHorizontal: 20, paddingBottom: primary ? 20 : 18, alignItems: 'center', gap: 4 }}>
    {children}
    {primary ? <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
      <FilledButton label={primary.label} onPress={primary.onPress} waiting={primary.waiting} waitingLabel={primary.waitingLabel}
        fill={fill} ink={ink} />
    </View> : null}
  </View>;
}
