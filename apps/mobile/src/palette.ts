/**
 * The complete colour vocabulary. This leaf module imports nothing so the
 * palette can be tested without loading React Native.
 *
 * Bright Luvani (direction B), the one design system (DECISIONS.md,
 * 2026-10-19). A warm paper ground, white cards, one deep ink, four saturated
 * colours that each lead a screen or report the tutor's state, and four soft
 * pastels for illustrated Explore cards. The chartreuse is still a highlighter
 * pen and never a surface.
 *
 * The C2 "bold rhythm" and Luvani-theme names (`boldRhythm`, `mainApp.light`)
 * survive only as aliases of these values until A2 and A3 move their screens
 * across; they no longer carry a hex of their own except where noted.
 *
 * Raw values live here: the paper and its inks,
 * the four colours, the scoped streak palette, the highlighter, and the STYLE values that only
 * ever sit on a colour ground or inside a drawing. Every other token is a
 * reference to one of them, so a value can only drift in one place. Old token
 * names that screens still write stay as aliases of a B value until the stage
 * that redraws those screens retires them.
 */

/** The single ground and its inks. Everything sits directly on this. */
export const paper = {
  /** The page itself. Every working screen sits directly on this. */
  ground: '#FFF6E9',
  /** Loading blocks, and the one fill the first three rungs share. */
  skeleton: '#EFE6D6',
  /** Alias of skeleton until the pressed washes and chip fills are redrawn. */
  groundDeep: '#EFE6D6',
  /** Cards and tiles. Pure white, no hairline, no shadow. */
  card: '#FFFFFF',
  /** The ink. Primary text, the primary button, the dark live ground. */
  ink: '#16123A',
  /** Secondary text on paper or on a white card. Never on a colour ground. */
  inkSoft: '#5C5A74',
  /** Alias of inkSoft. B has no third ink, so counts and placeholders stay words. */
  inkFaint: '#5C5A74',
  /**
   * The one hairline. Decorative dividers only. Folds the old #EADFCB and the
   * C2 border #DCD2C4 into one value (DECISIONS.md, 2026-10-19).
   */
  line: '#F0E6D6',
  /** Alias of line. B has one hairline, on the ground and inside a card alike. */
  lineOnCard: '#F0E6D6',
  /**
   * A recessed well inside a white card: a track, a quiet field, a stat
   * plate. Replaces the C2 sand #EFE6D9. Never on the ground itself.
   */
  inset: '#F5EEE2',
  /** Secondary words on a pastel (lavender, butter, peach, sage): 6.5+ on each. */
  inkOnPastel: '#4A4766',
  /**
   * The 1.5pt border of an input and the ring of an unchosen option. 3.6 on
   * white: a mark at the 3 floor, never words.
   */
  field: '#8A8499',
  /** Text and icons on a filled ink, blue or coral control. */
  onInk: '#FFFFFF',
} as const;

/**
 * The four colours. One leads a screen at most; the rest of the screen is
 * paper, white and ink. What may sit on each is fixed: white on blue and coral,
 * ink on sun and mint, and never the other way round.
 */
export const colour = {
  /** The brand. Onboarding, the next-scene card, the selected tab. White on it. */
  blue: '#3B2FE0',
  /** The tutor speaking, and the recap cover. White on it, never below 14pt. */
  coral: '#D63A22',
  /** Thinking, the plan, the focus sound. Ink on it, never white. */
  sun: '#FFC93C',
  /** Your turn, a can-do earned, a done tick. Ink on it, never white. */
  mint: '#2FD18B',
  /** The blue under a finger: a pressed blue control. White on it (10.9). */
  bluePressed: '#2A20B0',
  /** A pale mint wash behind a done or earned state. Ink or mintWords on it. */
  mintWash: '#D4F5E5',
  /** Green words: 5.3 on white, 4.5 on mintWash. The only green that letters text. */
  mintWords: '#1F7A52',
  /**
   * A pale violet ring (B0, 2026-10-20): a progress track, a decorative circle.
   * About 1.4 on white, so it is decoration only and never the only edge of a
   * control or a mark that carries meaning.
   */
  ring: '#D9CFE9',
  /**
   * A second violet, a chip ground on a blue card (B0, 2026-10-20). White words
   * on it clear the floor; onColour.blue never sits on it.
   */
  violet2: '#5A50EA',
} as const;

/**
 * The four soft pastels. Grounds for illustrated Explore cards and gentle
 * section cards, never for a primary action. Ink on them, or inkOnPastel for a
 * secondary line.
 */
export const pastel = {
  butter: '#FFE8AB',
  lavender: '#E9E3FA',
  peach: '#F7D8C7',
  sage: '#D4E2D7',
} as const;

/**
 * The mascots' own colours (UI-014): the cloud's underside and cheeks, the
 * toast's crust and face. The rest of each drawing reuses paper, colour and
 * pastel tokens. Static: the mascots look the same in light and dark.
 */
export const mascot = {
  cloudUnderside: '#C7DAD5',
  cheek: '#EF8770',
  toastCrust: '#F59A45',
  toastFace: '#F9B694',
} as const;

/**
 * The one soft lift (DECISIONS.md, 2026-10-19), reversing the old no-shadow
 * rule for illustrated Explore cards only. Ink at 0.45 alpha; the geometry
 * lives with the token in theme.ts.
 */
export const liftInk = 'rgba(22, 18, 58, 0.45)';

/**
 * Alias table for the retired C2 "bold rhythm" names. Every entry points at
 * the one direction-B value: muted is inkSoft, line is the one hairline, sand
 * is the inset well.
 */
export const boldRhythm = {
  butter: pastel.butter,
  violet: colour.blue, sun: colour.sun, paper: paper.ground, ink: paper.ink,
  white: paper.card, lavender: pastel.lavender, peach: pastel.peach, sage: pastel.sage,
  coral: colour.coral, muted: paper.inkSoft, line: paper.line, sand: paper.inset,
  /** An input's border and an unchosen ring (F921): 3.6 on white, never the line hairline. */
  field: paper.field,
} as const;

/**
 * The retired Luvani-theme semantic names. `light` is now an alias table onto
 * direction B; `dark` keeps its own values for the dark signed-in screens
 * (DARK_MODE_ENABLED is true, main/appearanceModel.ts).
 */
export const mainApp = {
  light: { background: paper.ground, surface: paper.card, inset: pastel.lavender, text: paper.ink, muted: paper.inkSoft, border: paper.line, hero: colour.blue, plum: pastel.lavender, teal: pastel.sage, rose: pastel.peach, ochre: pastel.butter, link: colour.blue, selected: paper.card, danger: '#C2341F' },
  dark: { background: '#151127', surface: '#25203D', inset: '#302A48', text: paper.ground, muted: '#C6BED8', border: '#514967', hero: '#363064', plum: '#322B50', teal: '#233F41', rose: '#49333F', ochre: '#493C2E', link: '#A79AFF', selected: '#4A4170', danger: '#FF9A85' },
} as const;

/** Exact approved editable illustration colours. */
export const mainArtColours = {
  light: { ink: paper.ink, cream: paper.ground, violet: colour.blue, lilac: '#DED6FF', gold: colour.sun, peach: '#FFBDA5', sage: '#CADFCB', softGold: '#FFE8A5' },
  dark: { ink: '#211C3A', cream: '#EEE8FF', violet: '#A79AFF', lilac: '#625980', gold: '#EDC976', peach: '#DBA5A5', sage: '#80B6AE', softGold: '#C4A66A' },
} as const;

/** Founder-authored sign-in divider and its short separating label. */
export const welcomeDividerInk = '#000000';

/** Decorative sign-in glow, exported from the founder's Figma motion. */
export const welcomeGlowColour = {
  rest: 'rgba(87, 69, 255, 0.12)',
  peak: 'rgba(87, 69, 255, 0.3)',
  settle: 'rgba(87, 69, 255, 0.16)',
  insetRest: 'rgba(222, 229, 255, 0.14)',
  insetPeak: 'rgba(222, 229, 255, 0.48)',
  insetSettle: 'rgba(222, 229, 255, 0.2)',
} as const;

/** The quieter earned-streak ground and its original flame illustration. */
export const streakCelebration = {
  ground: '#1CB982',
  flame: '#EE6031',
  orange: '#FF9539',
  gold: '#FFD45A',
  tipHighlight: '#FFF0B6',
  coreHighlight: '#FFF6D4',
  shadow: '#146B55',
  cream: paper.ground,
  ink: paper.ink,
} as const;

/**
 * The action colours. The primary action and the labels are ink, and the brand
 * is the blue. `label` is simply `primary`: this pins it so a second label
 * colour cannot creep back in beside it.
 */
export const accent = {
  /** The primary action: the one ink pill. */
  primary: paper.ink,
  /** Labels. The same ink as primary. */
  label: paper.ink,
  /** The brand blue, for the moments that lead in colour. */
  brand: colour.blue,
} as const;

/**
 * The one highlighter. A pen, not a surface: the band behind a French line,
 * the "you are here" stop on the level path, and the brand mark. At most one
 * per screen, always under ink, never the ground of a panel, tile, avatar, tab,
 * title, card or button.
 */
export const highlight = '#D8FF54';

/**
 * Signals. Words are ink, so the two word signals are ink and clear the text
 * floor by being ink. The tutor's coral is a mark on the orb and never words.
 */
export const signal = {
  /** Something to change. Set in ink; the words carry the meaning. */
  correspondance: paper.ink,
  /** A sound that is working. Set in ink; the words carry the meaning. */
  good: paper.ink,
  /** The tutor's voice. A mark, and never words. */
  live: colour.coral,
} as const;

/**
 * The voice circle's four states: coral, the tutor is talking; mint, your turn;
 * sun, it is thinking; ink, ready to be tapped. The intro teaches these states
 * in words, never by colour name, because the glyph and the caption carry the
 * state for a learner who cannot tell the colours apart.
 *
 * Mint and sun are too light to be a mark on paper, so the fill is never the
 * only signal: each state carries a glyph in the colour `onOrb` pairs with it,
 * and the caption beside the orb is ink.
 */
export const orb = {
  /** Coral. The tutor is speaking. Listen. */
  speaking: colour.coral,
  /** Mint. Your turn. Speak. */
  yourTurn: colour.mint,
  /** Sun. The tutor is thinking. One moment. */
  thinking: colour.sun,
  /**
   * Ink. The microphone is closed and the circle is waiting to be pressed. Not
   * a fourth state report: the primary control of the whole product, so it
   * takes the primary colour exactly as the pill does.
   */
  ready: paper.ink,
} as const;

/**
 * What sits ON each orb fill: the voice bars and the embedded status. White on
 * coral and ink, ink on mint and sun, so every glyph clears the text floor on
 * its own fill.
 */
export const onOrb = {
  speaking: paper.onInk,
  yourTurn: paper.ink,
  thinking: paper.ink,
  ready: paper.onInk,
} as const;

/**
 * What the words on each colour ground are set in: white on blue and coral, ink
 * on sun and mint, and never the other way round (STYLE section 4's forbidden
 * pairs).
 */
export const textOn = {
  blue: paper.onInk,
  coral: paper.onInk,
  sun: paper.ink,
  mint: paper.ink,
} as const;

/**
 * The secondary line on each ground: a meta line, the English under a French
 * line. Soft ink is never set on a colour, so each ground has its own. Coral
 * has no secondary and takes white; ink is the live-session dark ground.
 */
export const onColour = {
  /** 6.2 on blue. */
  blue: '#E4E1FF',
  /** White, 4.7 on coral: coral carries one text colour. */
  coral: paper.onInk,
  /** 7.0 on sun. */
  sun: '#3E3A56',
  /** 5.5 on mint. */
  mint: '#3E3A56',
  /** 10.7 on ink. */
  ink: '#C9C6DE',
} as const;

/**
 * The pending bars of the story segments on each ground. A decorative mark
 * beside the done bars, which are `textOn` of the ground; on paper the pending
 * bar is the hairline.
 */
export const segmentPending = {
  blue: '#7F78EB',
  coral: '#E47F6F',
  sun: '#D0A43C',
  mint: '#2AAB7B',
  paper: paper.line,
} as const;

/**
 * The illustrations' lilac. ILLUSTRATIONS.md allows it in the flat drawings and
 * nowhere else, so nothing under `src` but `art/flat/` draws it, and
 * `palette.test.ts` walks the source to keep it that way.
 */
export const lilac = '#B9A7FF';

/**
 * The fills under the four rung numerals. Rungs one to three share the one
 * skeleton fill under an ink numeral, and rung four is plain ink: no line left
 * to follow. The words in `rungLabel` say which rung is which, not the fill.
 */
export const rungColor: Record<1 | 2 | 3 | 4, string> = {
  1: paper.skeleton,
  2: paper.skeleton,
  3: paper.skeleton,
  4: paper.ink,
};

/**
 * Tints are retired (notebook redesign, 2026-09-27).
 *
 * Six soft papers used to sit under a place's row, a way into the tutor, a kind
 * of practice and the speaking rhythm, named by role in four small tables. The
 * app has one ground and one white card, so the tokens, the role tables and the
 * tinted primitives are deleted, and `surfaceContract.test.ts` refuses any of
 * them coming back: no `tint` token, no role table, no tinted row, panel or
 * disc, and none of the six hexes anywhere in source. DESIGN.md's Colour
 * section records the retirement.
 */

/** Decorative cloud-orb colours; never used for text or plan status. */
export const cloudOrb = {
  deep: '#6670FA',
  upper: '#7E8AFF',
  lower: '#BECBF9',
  milk: '#EBEFFF',
} as const;

/** Password feedback colours: strength always also has a readable label. */
export const passwordMeter = { low: colour.coral, medium: colour.sun, good: '#17623F' } as const;

/** Official provider assets retain their required brand colors. */
export const providerBrand = { black: '#000000', white: '#FFFFFF', googleInk: '#1F1F1F' } as const;

/** The lip under a raised tile or pill (F991): five named colours, each an existing value. A mark, never words. */
export const lip = {
  paper: paper.skeleton,
  peach: mainArtColours.light.peach,
  lilac: mainArtColours.light.lilac,
  sun: segmentPending.sun,
  blue: colour.bluePressed,
} as const;

/**
 * Direction B's semantic tokens, one set per appearance (DECISIONS.md UI-008,
 * 2026-10-20). Light is read straight off the canvas artboards and equals the
 * values above, so a screen drawn from `b.light` looks exactly as it did from
 * `paper` and `colour`. Dark follows the Figma M3 "Reviewed main app, Dark"
 * page (file sjAwoGinWQKvhGrWbgMO18, 307:364), the same values as
 * `mainApp.dark`. Screens read these through `useB()` (main/MainAppearance.tsx)
 * and never import a mode directly; a screen not yet rebuilt is pinned light.
 */
const bLight = {
  ground: paper.ground,
  card: paper.card,
  inset: paper.inset,
  line: paper.line,
  text: paper.ink,
  muted: paper.inkSoft,
  secondary: paper.inkOnPastel,
  /** The radio ring and the switch-off track: a mark, never words. */
  field: paper.field,
  /** Loading blocks, the pressed wash and the disabled fill. */
  skeleton: paper.skeleton,
  brand: colour.blue,
  /** The brand blue as a mark on a card or ground: a stage disc, a ring, a selected fill (founder's mark 2026-11-06). Never a page ground. */
  brandMark: colour.blue,
  brandPressed: colour.bluePressed,
  onBrand: paper.onInk,
  /** The soft words on a blue card (the artboards' near-identical soft lilac, folded into onColour.blue). */
  onBrandSoft: onColour.blue,
  violet2: colour.violet2,
  violetDeep: '#2E24B8',
  periwinkle: lilac,
  ring: colour.ring,
  sun: colour.sun,
  mint: colour.mint,
  mintWash: colour.mintWash,
  mintWords: colour.mintWords,
  /** The ink tick and star stroke on a mint disc, in both modes (B-Today, 2026-10-20). */
  onMint: paper.ink,
  coral: colour.coral,
  butter: pastel.butter,
  lavender: pastel.lavender,
  peach: pastel.peach,
  sage: pastel.sage,
  heroGround: colour.sun,
  heroText: paper.ink,
  heroCta: paper.ink,
  heroCtaText: paper.onInk,
  heroChip: paper.card,
  /** The one primary pill. */
  primary: paper.ink,
  onPrimary: paper.onInk,
  /** The 4pt lip under a drill's primary pill (drill B v2, UI-016): one step darker than `primary`. A mark, never words. */
  primaryLip: '#000000',
  /** The paper lip under a raised tile (F991). A mark, never words. */
  lipPaper: lip.paper,
  /** The blue lip under a chosen tile (F991). A mark, never words. */
  lipBlue: lip.blue,
  /** The quiet secondary button and chip. */
  quiet: paper.inset,
  link: colour.blue,
  avatar: paper.ink,
  onAvatar: paper.onInk,
  /** The sheet's scrim, drawn at 0.4 opacity. */
  scrim: paper.ink,
  danger: '#C2341F',
  tabCapsule: paper.ink,
  /** The capsule's 1.5pt rim, drawn in dark only (founder, 2026-11-07). Light equals the capsule, so nothing shows. A mark, never words. */
  tabRim: paper.ink,
  tabSelected: colour.blue,
  tabGlyphSelected: colour.sun,
  tabLabel: paper.ground,
  /** The "Hint" bar of the help legend (B-ThenNow, 2026-10-20). A mark, never words. */
  hint: cloudOrb.upper,
  /** The half arc of an ability practised with help (B-Journey). A mark, never words. */
  sunDeep: '#E0A800',
  /** The five-stage track behind the nodes (B-Journey). */
  stageTrack: '#EFE7F9',
  /** The art panel inside the peach Postcards tile (B-Journey). */
  peachSoft: '#FCEADF',
  /** Pending step bars on the peach drill band: 3.4 on peach in both modes, 3.9 (light) and 3.2 (dark) against the done bars (text). A mark, never words. */
  peachTrack: '#7B7385',
  /** The art panel inside the lavender Badges tile (B-Journey). */
  lavenderSoft: '#F5F1FE',
  /** The live room's outer orb ring and the mic's rim on blue, in both modes (B-Live, 2026-10-21). A mark, never words. */
  orbRing: '#4A3FE6',
  /** The halo behind a question's drawing on a sun band (B-Question, 2026-10-21, onboarding pinned light). A mark, never words. */
  haloSun: '#FFE08A',
  /** The halo behind a question's drawing on a mint band (B-OB-Q3). A mark, never words. */
  haloMint: '#8BEBC0',
  /** The pressed-edge shadow under the welcome's sun button (B-OB-Welcome). A mark, never words. */
  sunShadow: '#C99400',
  /** A selected mark on a card or ground: the paywall's chosen-plan border, radio and benefit tick (2026-10-21 UI-008). Never words. */
  mark: colour.blue,
  /** The dot inside a filled `mark` radio. */
  onMark: paper.onInk,
  /** The ink glyph on a sun disc, in both modes (the paywall's trial timeline). */
  onSun: paper.ink,
  statusBar: 'dark' as 'dark' | 'light',
};

export type BTokens = { readonly [K in Exclude<keyof typeof bLight, 'statusBar'>]: string } & { readonly statusBar: 'dark' | 'light' };

export const b: { readonly light: BTokens; readonly dark: BTokens } = {
  light: bLight,
  dark: {
    ...bLight,
    ground: '#151127',
    card: '#25203D',
    inset: '#302A48',
    line: '#514967',
    text: paper.ground,
    muted: '#C6BED8',
    secondary: '#C6BED8',
    skeleton: '#302A48',
    ring: '#514967',
    // Mint words on the dark teal wash and on a dark card: the mint itself
    // clears the text floor on both (palette.test.ts).
    mintWash: '#233F41',
    // 2026-11-06, the founder's dark marks: the mint and the sun softened for
    // the night ground, and the brand blue lifted where it is a fill or a mark.
    mintWords: '#2ABB7E',
    butter: '#493C2E',
    lavender: '#322B50',
    peach: '#49333F',
    sage: '#233F41',
    heroGround: '#363064',
    heroText: paper.ground,
    heroCta: '#E8B53A',
    heroCtaText: paper.ink,
    heroChip: '#4A4170',
    primary: '#6357F2',
    onPrimary: paper.onInk,
    // The lip is one step under the lifted dark primary, still a mark on the ground.
    primaryLip: '#5549E8',
    lipPaper: '#514967',
    lipBlue: '#5549E8',
    quiet: '#302A48',
    link: '#A79AFF',
    avatar: '#302A48',
    onAvatar: paper.ground,
    scrim: '#000000',
    danger: '#FF9A85',
    // 2026-11-07, the founder's choice "Ink capsule, lilac rim": the capsule stays
    // ink and takes a lilac rim that clears the mark floor on the ground. The
    // selected glyph keeps the full sun, because the softened one is 2.66 on the lifted blue cell.
    tabRim: '#65599A',
    tabSelected: '#6357F2',
    brandMark: '#6357F2',
    // 2026-10-20 UI-008, B-Journey and B-ThenNow: the stage track sits on the
    // dark card's inset, and the tiles' art panels one step lighter than their pastel.
    stageTrack: '#302A48',
    peachSoft: '#5A3F4C',
    peachTrack: '#94869B',
    lavenderSoft: '#3D3560',
    // 2026-10-21 UI-008, the paywall: violet is 2.4 on the dark ground, under
    // the 3.0 mark floor, so a selected mark takes the M3 link lilac and its
    // radio dot the dark ground.
    mark: '#A79AFF',
    onMark: '#151127',
    statusBar: 'light',
  },
};

/**
 * Today's sky (UI-015). The band behind the greeting follows the hour through
 * `skyView(hour, mode)`: a ground, a sun or moon disc, the profile chip and the
 * 4pt lip under each stat tile. It sits here, after `b`, so it can name the B
 * values it shares (the mascots' colours above are its neighbours in spirit).
 * White `onBrand` words and glyphs sit on every ground and chip and clear the
 * 4.5 text floor on each (palette.test.ts); the disc and the lip are
 * decoration and carry nothing a learner reads.
 */
export const sky = {
  light: {
    /** 05 to 12: the brand blue under the sun. White 7.9 on the ground, 5.6 on the chip. */
    morning: { ground: colour.blue, disc: colour.sun, chip: colour.violet2, lip: colour.bluePressed },
    /** 12 to 18: a lighter blue under a pale sun. White 6.4 on the ground, 4.6 on the chip. */
    afternoon: { ground: '#4B3FF0', disc: b.light.haloSun, chip: '#6A61F0', lip: colour.bluePressed },
    /** 18 to 22: dusk under a coral moon. White 12.1 on the ground, 8.4 on the chip. */
    evening: { ground: '#2A2390', disc: mascot.cheek, chip: '#433BB0', lip: paper.ink },
    /** 22 to 05: the ink night under a pale moon. White 17.8 on the ground, 13.2 on the chip. */
    night: { ground: paper.ink, disc: mainArtColours.dark.cream, chip: '#2E2860', lip: '#0D0A1A' },
  },
  dark: {
    /** 05 to 18: the dark hero ground. White 11.9 on it, 9.2 on the chip. */
    day: { ground: b.dark.heroGround, disc: mainArtColours.dark.cream, chip: b.dark.heroChip, lip: '#0D0A1A' },
    /** 18 to 05: near black. White 19.5 on it, 9.2 on the chip. */
    night: { ground: '#0D0A1A', disc: mainArtColours.dark.cream, chip: b.dark.heroChip, lip: '#0D0A1A' },
  },
} as const;

/**
 * Citron and Corail, the redesign's two themes (stage 6, S1; DESIGN.md
 * "Citron and Corail (building behind the flag)"). Raw values only: they live
 * here because palette.ts is the one file allowed to hold hex, and
 * look/tokens.ts names them. Nothing draws them until a route or surface joins
 * REDESIGN_READY with EXPO_PUBLIC_LUVANI_REDESIGN on.
 *
 * Source: handoffs/redesign-2026-12/stage5/tokens.md, from the stage 4 boards
 * (theme.css). The room is dark in both themes and uses the dark set. Every pair
 * is pinned in look/tokens.test.ts.
 * - Dark had no error colour on the boards; #FF9EB0 and #FF8FA3 are the
 *   founder's S1 check (2026-12-07).
 * - On ink is white in light and the ground in dark (white on the dark ink is 1.06).
 * - On ink-on-accent is white in every set (the room's sun-card button).
 * - Corail light's label on its coral is 4.55: no lighter label or deeper coral.
 */
const citronLight = {
  ground: '#FFF6CC', surface: '#FFFFFF', quiet: '#FFE98A', ink: '#1B1A3A', muted: '#57547A',
  action: '#2A45E8', onAction: '#FFFFFF', sun: '#FFD12E', second: '#FF6A48', error: '#B3261E',
  iconLine: '#1B1A3A', inkOnAccent: '#1B1A3A', speakMark: '#FFFFFF', halo: '#FFD12E', splash: '#FFF6CC',
  onInk: '#FFFFFF', onInkOnAccent: '#FFFFFF',
} as const;
const citronDark = {
  ground: '#14132B', surface: '#201F45', quiet: '#2C2A5C', ink: '#FFF8E0', muted: '#B5B2D6',
  action: '#FFD12E', onAction: '#1B1A3A', sun: '#FFD12E', second: '#FF7A5C', error: '#FF9EB0',
  iconLine: '#FFF8E0', inkOnAccent: '#1B1A3A', speakMark: '#1B1A3A', halo: '#FFD12E', splash: '#14132B',
  onInk: '#14132B', onInkOnAccent: '#FFFFFF',
} as const;
const corailLight = {
  ground: '#FFEBE3', surface: '#FFFFFF', quiet: '#FFD3C4', ink: '#2B1436', muted: '#6B4A70',
  action: '#F04A2A', onAction: '#2B1436', sun: '#FFC93C', second: '#7B4DFF', error: '#A81C3A',
  iconLine: '#2B1436', inkOnAccent: '#2B1436', speakMark: '#2B1436', halo: 'transparent', splash: '#F04A2A',
  onInk: '#FFFFFF', onInkOnAccent: '#FFFFFF',
} as const;
const corailDark = {
  ground: '#1E0F27', surface: '#2E1A3A', quiet: '#40264F', ink: '#FFEFE8', muted: '#CDB0CF',
  action: '#FF6F52', onAction: '#1E0F27', sun: '#FFC93C', second: '#A98BFF', error: '#FF8FA3',
  iconLine: '#FFEFE8', inkOnAccent: '#2B1436', speakMark: '#1E0F27', halo: 'transparent', splash: '#1E0F27',
  onInk: '#1E0F27', onInkOnAccent: '#FFFFFF',
} as const;

export const citron = { light: citronLight, dark: citronDark } as const;
export const corail = { light: corailLight, dark: corailDark } as const;

/**
 * Cloud's five colours per theme and place (stage 6, S2; stage5/tokens.md
 * "Cloud's colours"). Citron uses one set everywhere. Corail has its screens'
 * set in light, a room-and-dark set, and the splash's limb and shadow on the
 * coral sky. White fills inside Cloud's things (the cup, the card) take `body`.
 */
const cloudCitron = { body: '#FFFFFF', limb: '#FF6A48', ink: '#1B1A3A', accent: '#2A45E8', shadow: '#E5B700' } as const;
export const cloudColours = {
  citron: { screen: cloudCitron, dark: cloudCitron, splash: cloudCitron },
  corail: {
    screen: { body: '#FFFFFF', limb: '#F04A2A', ink: '#2B1436', accent: '#7B4DFF', shadow: '#F5C4B3' },
    dark: { body: '#FFF6F2', limb: '#FF6F52', ink: '#2B1436', accent: '#FFC93C', shadow: '#120818' },
    splash: { body: '#FFFFFF', limb: '#FFC93C', ink: '#2B1436', accent: '#7B4DFF', shadow: '#D9401F' },
  },
} as const;

/** The scrim under a sheet, in both themes and modes (theme.css: rgba(8,6,20,.6)). */
export const lookScrim = { colour: '#080614', opacity: 0.6 } as const;
