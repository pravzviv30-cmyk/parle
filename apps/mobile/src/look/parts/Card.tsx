/** A card and the lead card (theme.css .card, .lead; Pervenche's cards in Mélange, MF). */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useLook } from '../../main/bTheme.tsx';
import { lookRadii, lookShadow } from '../tokens.ts';
import { FilledButton } from './Buttons.tsx';
import { usePagePrimary } from './Page.tsx';
import { leadButton } from './partModel.ts';
import { Tap } from './Tap.tsx';

export function Card({ children, quiet, sun, list, label, onPress }: {
  children: ReactNode; /** theme.css .card in the quiet colour */ quiet?: boolean;
  /** .card.sun: the sun, words in ink on accent (S3). Chips on it take onSun. */ sun?: boolean;
  /** .ls: rows inside */ list?: boolean;
  /** A card that opens something presses as one control and says what it opens (S3). */ label?: string; onPress?: () => void;
}) {
  const { mode, room, colours: c } = useLook();
  // The boards' soft lift, light pages only (founder, 2026-12-16; surfaceContract.test.ts).
  const shadow = lookShadow(mode, room);
  const surface = { backgroundColor: sun ? c.sun : quiet ? c.quiet : c.surface, borderRadius: lookRadii.card,
    boxShadow: shadow?.card,
    paddingVertical: list ? 2 : 16, paddingHorizontal: list ? 16 : 18, gap: list ? 0 : 6 };
  if (onPress && label) return <Tap label={label} onPress={onPress} surface={surface}>{children}</Tap>;
  return <View style={surface}>{children}</View>;
}

/**
 * The lead card: periwinkle, with the colour card's ink pill (M1, M3). It places
 * the page's primary (Page primaryIn="lead") and never takes an action of its own.
 * `after` sits under the primary: the boards' link for the other way in (F1394).
 */
export function LeadCard({ children, after }: { children: ReactNode; after?: ReactNode }) {
  const { colours: c } = useLook();
  const primary = usePagePrimary();
  const { lead } = leadButton(c);
  return <View style={{ backgroundColor: lead, borderRadius: lookRadii.lead,
    paddingTop: 18, paddingHorizontal: 20, paddingBottom: primary ? 20 : 18, alignItems: 'center', gap: 4 }}>
    {children}
    {primary ? <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
      <FilledButton label={primary.label} onPress={primary.onPress} waiting={primary.waiting} waitingLabel={primary.waitingLabel} disabled={primary.disabled} onLead />
    </View> : null}
    {after}
  </View>;
}
