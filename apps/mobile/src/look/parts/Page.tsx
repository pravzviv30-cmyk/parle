/**
 * The page frame: the safe-area top, the side padding, an optional header,
 * scrolling content and ONE optional primary (P4, R5) in a pinned footer, or
 * inside the lead card when primaryIn="lead". A quiet secondary sits under it.
 */
import { createContext, useContext, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLook } from '../../main/bTheme.tsx';
import { lookPage } from '../tokens.ts';
import { FilledButton } from './Buttons.tsx';
import type { PrimaryAction } from './partModel.ts';

const PagePrimary = createContext<PrimaryAction | undefined>(undefined);

/** The page's primary when the lead card places it; undefined otherwise. */
export function usePagePrimary(): PrimaryAction | undefined {
  return useContext(PagePrimary);
}

/** A sheet's contents sit apart from the page, so a lead card there cannot draw the page's primary again (P4). */
export function WithoutPagePrimary({ children }: { children: ReactNode }) {
  return <PagePrimary.Provider value={undefined}>{children}</PagePrimary.Provider>;
}

export function Page({ header, children, primary, primaryIn = 'footer', secondary, overlay }: {
  header?: ReactNode; children: ReactNode;
  primary?: PrimaryAction;
  primaryIn?: 'footer' | 'lead';
  /** A QuietButton or LinkButton under the primary. */ secondary?: ReactNode;
  /** A toast or other overlay, drawn over the frame. */ overlay?: ReactNode;
}) {
  const { colours: c } = useLook();
  const insets = useSafeAreaInsets();
  const footer = primary && primaryIn === 'footer';
  return <PagePrimary.Provider value={primaryIn === 'lead' ? primary : undefined}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.ground, paddingTop: insets.top }}>
      {header ? <View style={{ paddingHorizontal: lookPage.side }}>{header}</View> : null}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: lookPage.side, paddingTop: lookPage.gap, paddingBottom: 24, gap: lookPage.gap }}>
        {children}
      </ScrollView>
      {footer || secondary ? <View style={{ paddingHorizontal: lookPage.side, paddingTop: 8, paddingBottom: insets.bottom + 12, gap: 4 }}>
        {footer ? <FilledButton label={primary.label} onPress={primary.onPress} waiting={primary.waiting} waitingLabel={primary.waitingLabel} disabled={primary.disabled} /> : null}
        {secondary}
      </View> : null}
      {overlay}
    </KeyboardAvoidingView>
  </PagePrimary.Provider>;
}
