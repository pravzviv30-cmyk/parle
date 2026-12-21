# Design

<!-- Recorded from the built artifact, not from intentions. Every value below is
     read out of apps/mobile/src/palette.ts and theme.ts, and palette.test.ts
     fails if this document and the code disagree on a colour. -->

## Mélange (building behind the flag)

Stage 6 of the redesign builds one theme, Mélange, behind a flag (DECISIONS.md
UI-027, UI-028). Mélange replaced Citron and Corail on 2026-12-16: Holo's
outlined pills, Pervenche's cards, periwinkle with pink and orange, ink on a
pale grey ground, and M6's dark mode. This section governs rebuilt screens only.
Bright Luvani, below, governs every other screen until S11.

- **Where the values live.** Hex lives only in `apps/mobile/src/palette.ts`
  (`melange`, `melangeShadows`, `cloudColours`). `apps/mobile/src/look/tokens.ts`
  names them; nothing under `look/` holds a hex. This doc names tokens, not
  values, so the palette tests above stay exact. The source is
  `six-directions/palettes.json` (key `melange`) and `MIX.md` in the redesign handoffs.
- **The flag.** `EXPO_PUBLIC_LUVANI_REDESIGN === '1'` turns it on. It is pinned
  "0" in every non-development build and the hosted preview.
- **The ready list.** A route or a named surface (`SURFACES` in
  `nav/redesignReady.ts`) draws the new look only with the flag on and its name
  in `REDESIGN_READY`.
- **One theme.** There is no theme choice: the device key, the Settings row and
  the preview's `&look=` are gone (MF, F1611).

| Token | Used for |
|---|---|
| `ground` | the page |
| `surface` | cards, sheets, fields, the tab bar, an unchosen option |
| `quiet` | pale fills behind words: notes, the lock badge, a quiet card, the waiting pill |
| `line` | shapes that only decorate: skeleton blocks, the bar's track, rules between rows, idle week dots, dashed frames |
| `ink` | text, outlines, the current tab's ring |
| `muted` | second lines, caps labels, placeholders, the waiting pill's outline |
| `action` | the one filled pill: ink in light, near white in dark |
| `onAction` | the filled pill's label |
| `sun` | periwinkle: the lead card, sun cards and chips, today |
| `second` | pink: Cloud's limbs, icon accents, a pink tile |
| `third` | orange: an orange tile |
| `soft` | the selected chip and option |
| `error` | the error line and danger links |
| `iconLine` | icon strokes |
| `inkOnAccent` | words, outlines and the pill on periwinkle, pink, orange and `soft` |
| `speakMark` | a mark on the action fill |
| `halo` | the ring round the mic pill |
| `splash` | the splash's finished ground (S8b) |
| `onInk` | text on ink: white in light, the ground in dark |
| `onInkOnAccent` | the words on the pill inside a colour card: white everywhere |

Each mode has a set with these 20 names, and the room has a third: the
near-black stage of the splash, in both modes (`RoomScope`, `lookSet`).

- **A shape that alone shows a state is outlined**, in ink or muted, never a
  pale fill on a pale page (R10): a chosen chip adds a tick, a chosen option
  fills its ring and ticks it. Shapes that only decorate take `line`.
- **Errors** keep the deep red in light; dark and the room use the founder's
  coral red (2026-12-16). The values are in `palette.ts`.
- **Shadows.** The card and the tab bar cast the boards' soft lift in light
  only (`lookShadow`); dark and the room have none. They are the only shadows
  in the new look, each held to one line by `surfaceContract.test.ts`.
- **Frozen shared set (R11).** Gabarito 500, 700 and 800, one family;
  headlines track -0.03 em, text is untracked. One type scale, one set of radii
  (cards 28, the lead 32, every control a pill, fields 18), heights (pills 60,
  fields 58, options 62, every target 44 at least) and lines (outlines 2), all
  in `look/tokens.ts`. Every pair is pinned in `look/tokens.test.ts` in light,
  dark and the room.
- **Named text styles (stage 6, step 3).** Type names a step of that scale
  through `lookText()`: `body`, `bold` and `strong` take `large`, `body` or
  `small`; `display` takes `title1`, `title2` or `title3`; `caps()` and `tab()`
  are their own steps. A part passes no size, line height or tracking of its
  own (`partsContract.test.ts`), and neither does a new or moved view: its
  stage adds it to that test's scan. Hierarchy between two steps comes from
  the weight and the colour, never an in-between size. Older views still pass
  a number until MP moves them; then the number form goes.

### Parts (S2)

A rebuilt view draws with the parts in `apps/mobile/src/look/parts/`, the marks
in `look/marks/` and Cloud in `look/cloud/`, and nothing else.
`look/parts/partsContract.test.ts` holds the rules:

- **One filled button.** `Page` and `Sheet` take one `primary`. `LeadCard`
  places the page's primary and never takes its own; a page that puts it in
  the lead draws exactly one `LeadCard`, and a sheet's contents never see it.
  A view never imports the filled button, a raw `Pressable`, `Tap` or an old
  part (P4, P1, R5).
- **Holo's shapes, coloured by `partModel`.** The one filled pill is the
  action; the quiet button is outlined in 2 points of ink; on a colour card both
  take the card's ink (`pillShape`, `onLead`). Chips and options take
  `chipShape` and `optionShape`; `partModel.test.ts` measures every one on
  every ground it sits on, in light, dark and the room. The lead card is
  periwinkle with the ink pill and white words (`leadButton`, R10).
- **The press** is `Tap`, the parts' own copy of The press: the surface scales
  to 0.97, options and round buttons to 0.95, still under Reduce Motion. On
  the press it answers in the hand once (Haptics, below): `tapSettled()` for a
  part marked `choice` (options and chips), `pressed()` for every other press.
  Never on press-in: that fires as the finger lands, so every scroll that
  starts on a part would buzz. The tab bar, which never scrolls, ticks on
  press-in when the tab changes, and on the press when nothing pressed in
  (TalkBack, a keyboard); the open tab stays silent. The sheet's scrim is
  silent. A view never fires a press haptic itself, and no part fires
  `celebrate()`: that stays with the real wins.
- **Sizes live in the parts.** The pills are 60, links and round buttons 44,
  fields 58 (outlined in ink, 3 when focused), options 62 (a pill with a 24
  point radio ring at the right), rows 60, tabs 52. The link is ExtraBold with a
  2 point underline 4 below it. No part takes a style from outside (R6).
- **The tab bar** draws the current tab as an outlined pill with its icon and
  label in a row, sized to its words; the others share the rest, icon over label.
- **Loading is blocks.** `Skeleton` draws `line` blocks. There is no spinner
  under `look/` (P5, R12).
- **Every control has a name.** `IconButton` needs a label. The header's back
  is a plain chevron called "Back" and never names the parent (R4, P6).
- **Moving parts hold still.** The toast, the sheet and the tab press move
  through the engine and take their motion from `partMotion`. With Reduce
  Motion nothing travels. The toast still leaves after its hold, 176 above a
  pinned footer (R15), and is spoken on iOS, as a field's error is.
- **The sheet** rises in and leaves the way it came. It closes on a scrim
  press, a drag down on the grabber, Android back and VoiceOver's escape;
  focus moves to its title; a long body scrolls and the keyboard lifts it.
  `Page` keeps a field and its footer above the keyboard too.
- **ConfirmSheet keeps the weights.** Cancel is filled and confirm is quiet. An
  irreversible confirm is the danger link (`.lnk.dng`). While it works, the
  confirm is off and says so.
- **The room** wraps itself in `RoomScope`: the near-black stage in both
  modes (`RoomOn`), with a light status bar.
- **Cloud** comes from `CloudSlot` only; a view never draws `CloudStill`. A
  host declares its ground. Cloud wears one set (`cloudColours`: a white body,
  pink limbs, a near-black pen line) and never sits on a dark ground: in dark and in the room
  only periwinkle takes it, and the slot draws nothing elsewhere
  (`cloudGroundAllowed`, the successor of P7). A host passes its placement
  round Cloud as the slot's `frame`, never a View of its own, so a refused
  Cloud leaves no gap. S2 draws stills
  of the moods and poses S3 uses, and the rest fall back
  to `idle` and `sit`. S10 swaps in Rive behind the same props. The marks and
  Cloud's new faces and positions wait on the illustrator's written OK.

Specimens: `?preview=look-specimen`, `?preview=look-parts` and
`?preview=look-cloud`, with `&mode=`.

### The tabs (S3)

Today, Explore, Speak, Practice and Journey, and the pushed Profile and
Friends, draw Mélange when the build flag is on; each route is on
`REDESIGN_READY` and the navigator picks its view with `viewFor`
(`nav/RootNavigator.tsx`). The old tabs still draw with the flag off.

- **Each view is a container and a body.** `look/<area>/<Name>View.tsx` reads
  the same hooks and models the old tab reads; a pure model
  (`look/<area>/<area>Model.ts`) says which state the screen is in and what it
  draws; the body draws it. Previews render the bodies with fixtures.
- **New parts for the tabs.** `Tile` (theme.css `.tile`: 64 high, radius 20,
  surface, one of the three accents or quiet), `Chip` (a word, or a control 44
  high that says it is chosen; French chips are read in French), `Pill` (a badge, never a control),
  and `Card` gains `sun` and an `onPress` that presses the whole card.
- **The tab bar** is the `TabBar` part with the five tab marks
  (`look/tabs/LookTabBar.tsx`), drawn when the focused tab is ready. It keeps
  the old bar's Practice dot (action), spoken label and tab announcement.
- **The lead's other way in** ("Type instead") is a link under its filled
  button (`LeadCard` `after`); links and text on the periwinkle lead take
  `inkOnAccent`. The lead's caps label sits top left.
- **A locked row** carries the `ListRow` `lock` badge, so a screen reader hears
  it is locked; the badge and any trailing mark sit centred on the row.
- **Profile is a page, not a sixth tab** (N12): a plain back chevron, no tab
  bar, and a labelled "Settings" button in the header (N13). Its Learning group
  holds the three rows Speak no longer shows.
- **A tab opened from a pushed page** returns to the one Tabs (`toTab`,
  `nav/leave.ts`; N2), in both looks.
- **Undrawn states** keep the old tab's behaviour and words, drawn with the
  parts and the standing patterns (P1 retry filled, P4, P5, P6).
- **The caps label** (the boards' `.eb`, `t.caps()`) is a Mélange role. The eyebrow retirement (UI-023) and the unslop scan's eyebrow ratchet
  hold Bright Luvani only.

### Four tabs and the day loop (S3b, founder 2026-12-15)

The UX structure proposals' changes 1, 5 and 7, in the new look only.

- **Four tabs:** Today, Speak, Practice, Journey (`LOOK_TABS`,
  `nav/tabBarModel.ts`). Explore stays a route so links and `toTab` keep
  working, but leaves the bar: it is Speak's **Library**, with a back to Speak
  on screen and on Android's back, and while it shows the bar lights Speak
  (`lookTabFor`). The old look keeps its five tabs.
- **Speak** gains a Library section under "Talk about anything": search the
  library, then "Something coming up?" with its Max lock. The recommended lead
  shows the scene's brief, Scenario, Goal and "Lines you'll need" (the
  scene's reference lines with their English), in place of the goal sentence.
  The brief makes the lead tall, so with it Start is pinned in the footer, in
  the lower third (R6). Minutes keep a no-break space ("2 min").
- **Today's scene lead is the day's loop**, a list card under the lead:
  Warm up (opens the scene preview, which plays the lines; only for a scene
  with lines), Speak, Lock it in (the recommended sitting). A tick means the
  activity log holds it today (a conversation or lesson; a drill after it);
  the warm-up keeps no record, so it never ticks. The filled button follows
  the loop: Start, then "Lock it in, 2 min" once you have spoken and the
  recommended sitting has something to practise. "After this"
  and Today's three (the XP quests) are gone from Today. A past correction no
  longer takes the lead from a scene: a fix leads only when there is no scene
  (`leadWithFix`); fixes live in Practice.
- **The week line is weekly:** "3 practice days this week", "This week starts
  now" on an empty week, Monday first; no words about what was missed. It sits
  under the day dots, never beside them.
- **Still elsewhere:** Explore's "Words and phrases" and "A little practice"
  stay in the library until S5b gives them a home in the Phrasebook and
  Practice (those screens are S5b's).

### Journey and keepsakes (S6)

Streak, Postcards, Your week, Goal step and Then and now, and the four
takeovers and the phrase toast (`CelebrationHost`'s two surfaces), draw
Mélange on the same terms as the tabs.

- **Journey leads with what you can now say** (UX change 7, founder
  2026-12-15): the can-dos first, grouped by situation, earned on your own
  first; then Then and now; then level, XP and the streak in a smaller card
  under the week's line ("You spoke French on three days this week.",
  Monday-first, a fresh start each week). Nothing locked leads; on Free Your
  French leads. The learner's own recordings are not kept, so the proof is in
  words until the founder decides otherwise.
- **No loss wording.** The repair says "Pick up your {n}-day streak" and its
  takeover "carries on"; the repair card is white, no red, no countdown.
- **The sun takes the band** on the streak and the takeovers in both themes
  (P7). Each takeover has one idea and one filled "Continue" and never
  dismisses itself; Reduce Motion draws it still.
- **The badges sheet has no zero tiles** and no "0-day streak": nothing earned
  says "Badges you earn show here." over the next three; the badge keeps its
  medal.
- **Failure pages fill the retry (P1)**, Postcards included ("Read it again").
- Previews: `look-streak-*`, `look-takeover-*`, `look-toast-saved`,
  `look-postcards-*`, `look-week-*`, `look-goal-*`, `look-thennow-*` and
  `look-journey-badges-*`.

### Settings, account and plans (S7b)

Settings, Learning preferences, Subscription, Tutor memory and the plans wall
draw Mélange when the flag is on and their routes are ready. Four
pages exist only in the new look and only the new Settings opens them:
Delete account, "How your tutor corrects you" (`Corrections`), Data and
privacy, and Help and about. The stage contract with the folded plan review is
`handoffs/redesign-2026-12/stage6/s7b-contract.md`.

- **Views render controllers.** The wall draws `useWallController` and Delete
  account draws `useDeleteAccount` (S7a); every other read and write goes
  through a container outside `look/` (`settings/use*LookData.ts`), so the
  import ban holds and no view buys, restores, deletes or signs out itself.
- **Settings is a calm list:** no filled button. Sign out is the last plain row
  of the account group and asks first (cancel filled, sign out quiet); Delete
  account sits alone at the bottom, quiet, and opens a full page whose filled
  button is "Keep my account". Every back on these pages leaves the delete
  draft cleared.
- **Row by row to boards M4 and M6** (stage 6 step 4): the Plan card holds
  "Plan" and its rows in `inkOnAccent`, each ending in the 32 pt ink disc with a
  chevron, periwinkle in both modes. Cloud winks on a perch over it, standing on
  the page, so dark refuses it (the periwinkle disc is MP's, MP-L5). Group
  headers are sentence case in `muted`. A chevron only where a row opens a page
  or a sheet; Email, Sign out, switches and the status retry draw none. Delete
  account is a link alone below the list. One Cloud on the page.
- **The switch** (`SwitchMark`, board M4 `.sx`): off a 2 pt ink outline with an
  ink knob at the start, on an ink fill with the knob at the end. The row is the
  switch (`ListRow switchOn`, role switch with its state), so no On or Off words;
  a saving switch is disabled and keeps its role.
- **One editor per setting.** The correction style is edited only on its own
  page; Learning preferences and Tutor memory show a row that opens it.
- **The reminder time** is one sheet: "When I usually practise" (smart) first, then the
  four times. Save shows only once the choice changes.
- **The wall** keeps its close everywhere but "you're all set", which never
  shows without a server-confirmed entitlement. Loading is blocks with no
  Cloud; a failure fills its retry (P1). A button names the plan ("Choose
  {plan}", L1). The current plan's button is disabled. Tier and billing period
  stay fixed during checkout and its held check. A trial receipt uses the
  terms of the purchase that was confirmed. Restore stays quiet and its result
  is visible when plans are unavailable. The wall opened from a refusal draws
  the out-of-time card:
  "Speaking is paused for now" over the refusal's own words, free practice
  filled as the page's one button and "See the plans" quiet on the card when
  the store returned a plans page. The card owns the heading and Cloud (F1513). `look/plans/OutOfTimeCard.tsx` is there for
  Today, Speak and the room.
- **Subscription** never reads "Free" when the plan could not be checked; its
  retry is filled there and restore stays quiet.
- **Shared children name no parent** (N3): Subscription's and Learning
  preferences' backs say "Back" in both looks. The wall's way to Practice
  returns to the one Tabs (`toTab`, N1) in both looks.

## UX rules (the founder's standing checklist, 2026-12-01)

Cite these by number in reviews and briefs.

- **R1 Value before money.** The learner hears and says some French before any account, card or paywall.
- **R2 Progressive disclosure.** Show the few controls most people use; the rest sits behind one "More" or a sheet.
- **R3 Convenience.** Meet the learner in the moment: resume, ask for the mic when speaking starts, never a guilt nudge.
- **R4 Don't make people think.** Every screen answers "what next?"; icons carry labels; results are shown, not implied.
- **R5 One action per page.** One filled button per screen. Everything else is quiet.
- **R6 Touch targets.** Primary actions in the lower third; every target 44 points at least; nothing essential in top corners.
- **R7 White space.** Do not fill a gap because it is there, but uncluttered must not mean bare.
- **R8 Chunk lists.** Groups of three to seven, with headings; long sets collapse.
- **R9 People are emotional.** Design the tense moments; Cloud encourages, never a sad face.
- **R10 Contrast over beauty.** Text 4.5 to 1, large text and controls 3 to 1, light and dark, every theme. Fix the colour.
- **R11 Be consistent.** Each theme freezes two fonts, one type scale, one set of radii, one line weight.
- **R12 Speed as a feature.** Skeletons where content loads; Cloud thinks only while real work runs. No faked waits.
- **R13 Design the unhappy path.** No mic, connection lost, nothing saved, out of minutes, sign-in failed.
- **R14 Clear, short labels.** Plain verbs: "Start", "Next", "Save".
- **R15 Delight.** Small moments only where they matter, and all respect Reduce Motion.

## One system: Bright Luvani

Luvani has one design system, direction B, "Bright Luvani" (DECISIONS.md,
19 October 2026). It replaces the three that ran side by side: the C2 "bold
rhythm" onboarding look, the Luvani theme on the paywall and account screens,
and the earlier revamp B composition. The tokens are already one set. Screens
move onto the shared parts in two later steps: A2 rebuilds the buttons and
cards in `components.tsx`, and A3 changed the tab bar to five tabs. The old
token names (`boldRhythm`, `mainApp.light`, `boldType`, `paper.lineOnCard`)
stay exported as aliases, so nothing breaks and nothing drifts.

The world is warm paper, white cards, one deep ink and Outfit. Four saturated
colours lead a screen or report the tutor's state, and four soft pastels
(butter, lavender, peach, sage) carry illustrated Explore cards. Chartreuse is
a highlighter pen, never a surface. One soft lift sits under an illustrated
Explore card and nowhere else. There are no gradients, no uppercase metadata,
no italic French and no nested white cards.

The game layer is real and earned: the streak (`StreakScreen`), the level and
its XP (`game/LevelXpCard`), today's quests (`game/QuestsCard`) and badges.
Every number comes from saved records, never from a guess, and a missed day is
never a punishment. There are no visible Friends ranks and no rank names.

Learners see five stages: Starter, Basics, Everyday, Chatting and Confident.
CEFR levels (A0, A1 and up) stay internal, in code and in these docs.

Dark mode is on for the main app (DECISIONS.md UI-008). Every signed-in route
is in `DARK_READY` since 21 October 2026 (step 12b converted the screens with no
artboard to the tokens); onboarding and the first scene stay light by rule. See
[Dark mode and the B tokens](#dark-mode-and-the-b-tokens-ui-008).

### Layout

Layout follows viewport size, safe areas, font scale and rotation, never phone
model names. Compress decorative art first, keep every target at least 44
points, and let reading and action regions scroll at large text or in
landscape. Frames have 24-point gutters and a reading column at most 560 points
wide; on the web the app is a 460pt centred column. The full billed amount and
period stay near a purchase action, and large text is never capped to fit,
save Today's greeting, which stops where its hour word fills its column (F957).
Page gaps between separate things come from `RHYTHM` in `theme.ts`: 12 between
list items and stacked tiles, 20 between separate cards, 32 between sections.
Gaps inside a card are the card's own. Today's sky tiles sit 16 above the hero.

### Composition rules

- Five tabs: Today, Explore, Speak, Practice and Journey (route names `Home`,
  `Explore`, `Tutor`, `Practice`, `MyFrench`). Profile opens from the
  labelled avatar; Settings is its first row and optional Friends follows it.
  Route identifiers and the Friends URL stay stable.
- Every view model below lives in a plain module (`home/todayView.ts`,
  `main/exploreView.ts`, `tutor/speakTabView.ts`,
  `practice/practiceTabView.ts`, `journey/journeyView.ts`,
  `scenes/scenePreview.ts`, `practice/fixesView.ts`,
  `journey/thenNowView.ts`); the screens are layout. A design line with no
  data behind it is not drawn, and a section with nothing true to say is
  hidden rather than filled.
- Lock badges come from one seam. A surface draws `LockBadge` only when
  `access/featureAccess.ts` answers locked, and that seam mirrors
  `purchases/featureLocks.ts` (`featureLockedNow`, failing open). A locked
  item that has no route of its own opens the Wall through `tapThrough`.
  Every badge and every spoken lock passes its feature (or, for a lock that
  is not a feature, its plan), so it names the plan that opens it, and the
  Wall is opened as `Wall { entry: 'locked', feature }` (F910).
- Stage words, never CEFR: Starter (A0) and Basics (A1) on Journey, Speak and
  the scene preview of a guided mission, then Everyday, Chatting and Confident
  as Journey's future stages that claim nothing. "Starting out" survives only
  as Explore's tier filter chip, and a daily scene's tier.
- Help is said in words only, the ladder's four: Line given, Choices, Hint and
  On your own (`HELP_WORDS`). No number, percentage or dot stands for help.
- Live speaking time comes from `purchases/planStatus.ts`. The free plan says
  its whole minutes left and when they come back; a paid plan says its 30-day
  pool, "412 of 600 minutes left. Fresh minutes on 27 November." (F935,
  founder decision 21), never a per-day figure. A Max-only entry a Max learner
  sees says "Included in Max" (`access/includedInMax.ts`). A scene's length is
  an estimate said as "about n min".
- Today, top to bottom (UI-015): the sky band, full bleed, in the hour's
  ground, with "Bonjour, Name" (or "Bonsoir, Name" from 18:00, no full stop: founder, 2026-11-06) on one line when the name fits (drawn over the clouds) and with the name under the word when it does not, growing at large text only as far as the hour word fits its column (F957),
  the profile button on the sky's chip, three chunky stat tiles (streak days or
  "Start" over "today"; minutes against the goal, "<1" under a minute; the XP
  level number over "level"; never a nought) and the nudge line. Then the hero,
  the first stop of Today's path (UI-012 order, `todayStops`), on one white
  hero card overlapping the sky at the card radius. No eyebrow sits over any
  title on Today (UI-023): the title stands alone and one meta line sits under
  it. The hero is one of these:
  - **The fix** (only with a fix, and only when the drill would open on an
    exercise that hides the French): free on every plan, with no lock and a tap
    that opens the drill (REV-002, founder 2026-11-18), the English line as the
    header that leads, "One fix: how would you say this in French?", the
    inset panel saying what shows after the try ("Your line from {day} and
    {tutor}'s version show after you try" when the day is known), and the
    lipped "Say it better, then compare".
  - **The next scene**: the butter drawing tile beside the title (sized to its
    column by `fitTitle`, 28, 24 or 20), the meta line "About 3 minutes, scene
    2 of 3" (the time alone for a bare next scene, the time then any other
    label as it is, `sceneHeroLine`), a "Uses" chip only when the last
    conversation's phrase is one of the scene's lines, the lipped Start
    speaking (the mic, or the keyboard when typing) and "Type instead" as the
    one quiet word under it.
  - **Tutor unreachable** (the gate held a start back): "Something you can do
    now" with "We can't reach your tutor right now. Here's something you can do
    while we try again."; at Starter the café line with "Try this line", past
    it the pointer to the phrase and review below; and one quiet "Check again",
    which reruns the held start. Start speaking and Type instead are not drawn.
    The device-offline lead is the same part, saying "You're offline. Here's
    something you can do without a connection."
  - **The plans** when a trial cannot start: the heading, the words, what the
    learner keeps and "See the plans"; at Starter "Try the offline café line"
    as the one underlined word (`GhostButton`), past it a Review secondary on
    sage.
  - **Held** (out of time, or "Your paid plan has ended." when lapsed; "See
    the plans" only when lapsed). Past Starter with Review due there is no
    card: the sky ends under the tiles, the held words sit on the paper 20pt
    below it, and the sage `LipTile` "Review N phrases", About 2 minutes, with
    the watering plant and a chevron is the focal point (`heroCarriesReview`,
    UI-019 4A). Held at Starter, the hero card holds only the held words, and
    the café line moves to the path's phrase row, so it is drawn once. With a
    starter's typed line, the starter card follows the words.
  - **The starter card**, or Explore when there is no next scene.
  While the lead decides, the hero is one sand block, the same as the page's
  loading block; "Finding your next task" is never drawn on it. The hero is
  held on the loading frame until billing answers. Then "Today's path", the
  stops after the hero as flat rows on the route rail (`home/RoutePath.tsx`
  `RouteRow`). Every row is one press that ends in a chevron and names no
  action (UI-023, F954): the scene (when the fix is the hero) with its meta
  line; Today's phrase, its French as the title and its English as the line,
  on lavender (held at Starter, the café line instead: the French, then its
  English with "Free offline practice.", opening the shadowing practice); and
  "Review N phrases", About 2 minutes, only when Review would deal cards and
  the hero is not already carrying it (the row waits while the hero decides).
  The review is named by `reviewRow` alone, on the row and on the hero's door.
  Under the path: today's three quests ("n of 3 done", XP chips in butter and
  sage), Coming up under its title (the latest life event the tutor
  remembers, "{when}, {tutor} remembers", the trial pill from the tutorMemory
  lock, Rehearse now to RealMoment and Not now for this app session; no
  countdown or checklist until Phase C; hidden with no event or with memory
  paused), and Your week in French under its title ("n minutes practised, n
  phrases saved" over seven local days, with "See your week"; absent with no
  evidence). The path is one column at every width. The status bar is light
  over the sky and takes the theme's own style once the sky has scrolled up
  under it. No iOS scroll edge fade covers the sky or the top of any tab: the
  Tabs screen and each tab's own screen turn the top edge effect off, and the
  screen root stays a native container so the hidden setting reaches the
  scroll view (F959).
  At 320 the tiles stack their coin above the number, and at
  accessibility sizes they become three full-width rows.
  Rebuilt to the artboard in light and dark on 2026-10-20 (UI-008); the blue
  practice lead, "Where you're starting" and the friends card left Today, and
  review came back as the path's row on 2026-10-29 (UI-012). Loading never claims the learner has no history.
- Explore: search, then four filter chips (Starting out, Under 5 min, Free,
  offline, With your tutor), Prepare for something real with its badge, the
  topic tiles, situations, a blue "Live with your tutor, picked for you" card
  from the learner's own answers, a little practice, and words and phrases.
  Each situation opens the scene preview. Rebuilt to the artboard in light and
  dark on 2026-10-20 (UI-008) from `explore/ExploreParts.tsx`, with the art,
  pastels and badges decided in `main/exploreArt.ts`: the chips and A little
  practice (every real door) run off the right edge; the topic tiles carry
  their canvas drawing on a circle and floor ellipse with the lift; Take the
  conversation further shows the lavender "Free sample" pill or the round lock
  from the Explore access labels. "free, offline" never appears on a live
  situation.
- Scene preview: a full-bleed `heroGround` band at the top (sun in light,
  plum in dark; under the status bar, its bottom corners at the card radius, the back button and
  the scene's topic drawing inside it, the café table where the canvas has
  none) with topic and stage, the English and French
  titles and minutes; what you'll practise; "{tutor} plays {part}." in muted
  `meta` (F942, from the mission's `tutorPart`); "The barista might say" only where
  an authored opener ships on the device, otherwise "You could start with" the
  learner's own opening line; the lines with hear buttons; the 56pt Start
  with the tutor; and the 48pt free practice of the lines, which uses no speaking time. An
  unknown id says so and returns to Explore.
- Speak (rebuilt to B-Speak in light and dark, UI-008, 2026-10-20): the
  subtitle names the tutor; the `heroGround` card (eyebrow "Next" for a pick
  that only follows the path order, "Recommended" for a pick with a reason, the
  goal line when the goal chose it; F856) carries the
  café drawing (beside the words on a wide card, in a band above them on a
  phone or at large text: `sceneCardGeometry`, F920, the same rule as
  Today's scene card), the scene's goal, its minutes and "Uses live minutes" (F857) as
  `heroChip` pills, the Speak/Type radios on the `butter` track (the chosen
  cell on `heroChip` with a tick), the two preference chips outlined in
  `heroText`, "Prepare first, free" to the preview and the 54pt `heroCta`
  Start; the stage's starter scenes as one card of rows on sage, sun or
  lavender tiles with the check, the brand Next pill or a chevron; "Same
  scene, a bit less help" on a card with a dashed `periwinkle` edge only when
  a replay would really start with less help (the twist; authored twists wait
  for D2); the `brand` Talk about anything card whose chips are the learner's
  remembered interests and life events (else their own suggestions) and their
  own topic on `violet2`; the tutor row (orb, Change voice, lavender speaker;
  the signature shows while the sample plays); three drawn pastel tiles
  (three, two or one to a row from `tileColumns`, so a title never breaks
  inside a word); and the minutes band with See your minutes.
- Practice leads with the learner's conversations: a search over this page's
  titles and summaries (on the device), topic tabs, Pick up where you stopped,
  Comes up often (one authored pattern, never a count; the card opens Your
  fixes and "Practise this" a drill when one exists), the newest conversation
  as the large butter-banded card (its fixes, three steps, Talk about it
  again) and older ones as small cards (Practise it, Talk again), then the
  Mix, Saved phrases ("Used n times" from each card's own counter, never a
  count of conversations) and Saved conversation text, then the sound guide
  and compare. No minutes on a step, the mix or a pattern. With no
  conversation, the empty page offers a first one, Café basics (its cost
  line, no "free") and Sounds of French, each with the round lock when the
  seam says `sounds` is locked, and the dashed saved box. Rebuilt to
  B-Practice and B-Empty-Practice in light and dark (UI-008, 2026-10-21).
  Shadowing plays the tutor's bundled audio, records a temporary local take
  and offers comparison without judging it; finishing records an active date
  only after a durable write.
- Your fixes: This conversation or All conversations, then Comes up often.
  Attempt before reveal: the first untried fix is the try-first card (its
  English only, Say it or Type it), every other untried fix a collapsed row
  with Try it, and the learner's line, the better French and the reason show
  only after a try. Phrases from the conversation follow, and Practise all
  fixes is free. Rebuilt to B-Fixes in light and dark (UI-008, 2026-10-21).
- Journey ("Your journey"): with no finished scene, the butter card with the
  map-route drawing and its one 46pt "Start {scene}". Otherwise a full-bleed
  brand band (stage eyebrow, title, card-filled avatar, the sun Level pill with
  its 8pt XP bar, and up to three white stat tiles: days in a row, min
  practised, phrases saved; an unread figure is left out), Where you are (five
  38pt nodes on a track, the current one brand with a lavender ring and
  "You’re here" under its name), What you can do (check, half ring or empty
  ring, with no "n of m" count), Then and now (first and best cells, dashed
  until there is a best), French you've used as lavender chips, the mint Help
  you needed card with the tutor-orb, Your sounds (letter tiles, one Practise
  link) only with a saved check, Your week in words as three dot rows, and the
  Postcards and Badges tiles. A locked section keeps its heading and badge with
  one teaser line. Rebuilt to B-Journey and B-Empty-States in light and dark
  (UI-008, 2026-10-21); the Badges sheet stays light until its parts are.
- Then and now: the help legend (four bars: Line given, Choices, Hint, On your
  own), then one card per guided scene with its icon tile, the first try we
  still have next to the best (each a help word, a bar and its date), a dashed
  "Try again to see your best here" and a 44pt Try it again (to the scene
  preview) while there is no best, and a one-line card for a scene not tried.
  Free conversations do not appear, and the footer says why. Rebuilt to
  B-ThenNow in light and dark (UI-008, 2026-10-21).
- Review (B-Review, B-ReviewReveal, UI-008, 2026-10-21, light and dark): the
  butter ground (M3 ochre in dark) and the 44pt close disc, with the header's
  centre left empty because the founder holds the "3 of 5" count back. The
  white card (the card radius) carries the tag pill, "From {conversation}" when the
  phrase came from a pack's correction, "How would you say this in French?",
  the prompt at 27 bold and the cafe-table drawing in its corner; I said it
  (56, mic glyph only, nothing records) and Type it (50, which opens the field)
  sit under it with "Have a go first. The answer shows after." Turned over, the
  French sits in the mint panel with a 48pt speaker, "Also fine:" shows the
  drill bank's other accepted French when there is one, "You said it" or "You
  typed" follows, and the grades are three filled 64pt tiles (Again, Got it,
  Easy) with no interval line, held by the founder.
- Drill (B v2, UI-016, 2026-10-31, light and dark; spec
  `docs/changes/drill-b.md`): every drill and practice surface stands in one
  frame, `drill/DrillFrame.tsx`. The header row holds the 44pt close disc and
  the living bar. Under it the stage band (its bottom corners at the card
  radius) carries the prompt (`bType.prompt23`) and the meta line, on the
  family's band token from `drill/drillStage.ts`. No stage draws an eyebrow
  (UI-023): the kind's task joins the meta line (`taskLine`: the tag, a full
  stop, then any English line), Listen and type takes its task as the header
  prompt, say it aloud lets the French lead, Review's tag joins its meta line,
  and Sound check draws no label over its title. The answer area
  sits on the `ground`, and the foot holds one primary pill with its lip
  (`PillButton lip`, `primaryLip`). The families are Choose (lavender), Build
  (butter), Write (sage), Speak (peach) and Review (butter). Fixes takes the
  family of its answer: say it is Speak, type it is Write.
  There is one tile, `LipTile` (options, word chips, slots, grades and Fixes),
  one field and one mic, `drill/SpeakMic.tsx`. Cloud appears at moments only:
  on the right sheet, listening on a speak drill, and at the ending. It is
  never on the question. On say it aloud the speak controls are pinned in the
  frame's foot, the thumb zone: the mic and its label (or, without a mic, "Type
  instead" and "I said it") and "Unable to speak right now?". While the mic is
  live, Cloud listens full size in its `listen` pose in the space the mic left,
  above the foot; without a mic, the muted mic picture sits there instead. The
  foot holds no picture, so it fits every phone (UI-019). Over the other speak
  drills' mic, Cloud listens in the slot's unchanged 77pt, so that mic never moves.
- Empty states (B-Empty-States anatomy, `empty/EmptyStateCard.tsx`): the card radius,
  padding 20/18, the drawing, a 19 bold title, a 15/1.45 body and one 46pt ink
  button. Review and the drill bank with nothing due draw the posed Cloud cheer
  (`figure`, limbs in the theme's ink) with Done; Speak's away card is lavender
  with coffee-break, the retry and the bundled offline line. The conversation
  and memory pages use the phrasebook drawing with Choose a scene; those routes
  follow the device since 2026-10-21 (UI-008 step 12b).
  **Centre stage** (`stage`, UI-019 4A) is for a quiet moment that is the
  screen's whole content under its own header: no card, the mascot and the words
  centred on the screen's own ground, the title at `stageTitle`, 28 extra bold (UI-023). The phrasebook with nothing kept
  draws Cloud holding the book, "Your first kept phrase lands here.", "Keep a
  line in a conversation and it waits here, ready to hear again.", and Choose a
  scene pinned in the foot. Speak out of the free conversation (only on the
  free plan with nothing left) draws Cloud resting, says the refill in the plan
  band's own words and opens the plans in flow; the rest of Speak stays under it.
- Live rooms keep the real start, pause, type, help, slower, English and leave
  paths. Since 2026-10-30 the room is direction D, face to face with a notebook
  (UI-014). It keeps its blue ground in both themes (UI-008):
  - **Top bar:** the leave disc, the scene and its pace ("About N min", the
    scene's own pace, never the allowance), and the `…` room menu disc, which
    carries a sun dot when a report is saved.
  - **Goal stamps:** done is a mint disc with the ink tick, current is a sun
    disc with its number, and to do is an `onBrandSoft` ring. The current
    goal's short label sits beside them; a screen reader hears the full goal.
  - **Portrait stage:** the learner's tutor portrait (F945), centred in the
    blue space left above the sheet. Level rings move with the real room level
    (`LevelRing`) in sun while the tutor speaks and mint on the learner's turn,
    with a dashed sun ring while the tutor thinks.
  - **Notebook sheet:** on the theme ground, growing upward as the scene goes
    on. It holds the narration (the role line "{tutor} plays {part}." first,
    F942), then the newest tutor line large with its English and a hear button,
    and older lines in French only. The learner's lines carry the sun mark.
    Each recast sits in the margin on lavender with the toast beside it, with
    the existing "Why?".
  - **Dock:** Type, the cloud mic (the cloud mascot with an ink edge, its face
    following the room) and Help.
  - **Room menu (`…`):** Show every line, Quiet voice, Tap to send and Report
    this reply.
  - **Help:** opens the cream sheet (the M3 ground in dark) over a 0.4 scrim,
    with the toast peeking over its edge. It holds what the tutor asked, the
    ladder (Hint, Choices, Line given) over the live rung, the rung's content,
    "More help: show the line", "Say your choice" and the footnote, with
    Simpler, Give me a moment and In English under it.
  - **Spoken only:** the room's state ("Émilie is speaking") is a live region
    that is not drawn, because the ring colour shows it.
  - **Where it lives:** parts in `live/StageParts.tsx`,
    `live/NotebookParts.tsx`, `live/DockParts.tsx` and `live/LiveParts.tsx`;
    rules in `live/liveRoomView.ts` and `live/notebookView.ts`; the plan is
    `docs/changes/live-room-d.md`.
- The room's last minute (VOICE-018, 2026-10-25): the pill stays "About N min"
  and never counts down. When the agent sends `wrap-up`, the note above the dock
  reads "Nearly time to finish. {Tutor} will wrap up after this.", with no
  number, in Speak and Type. The note line shows one thing, in this order: the
  wrap-up note, the typing note, the tap-to-send note, the Quiet voice note.
- Tap to send (VOICE-019): a "Tap to send" switch in the room menu, under Show
  every line and Quiet voice, Speak only. While it is on, a mint pill with ink
  text, "Send" (screen reader: "Send what you said"), sits above the dock, at least 54pt
  tall and growing with large text; mint already means "your turn". It is
  disabled while the tutor speaks and once a turn is sent. The note reads
  "Speak, then tap Send when you're done.", then "Tap Send when you're done."
  while they speak, and "Sending what you've said in a moment." ten seconds
  before the 60 s cap. Settings, Practice: "Tap to send", "Take all the time
  you need. Your turn ends when you tap Send, not when you pause." A guest's
  first practice gets the wrap-up note but not the switch.
- The end of a conversation is one scroll in the end scene's frame
  (UI-020): the lavender band with Cloud and Toast, the eyebrow, headline and
  credit line, the scene's goals, the tiles and the line said well, your lines
  with "Hear it said", one phrase kept on a lip card, small fixes, one sound
  row (or "One thing to tune" when there is no sound) that opens a sheet, then
  next time. On a core-earned can-do the title is "You can now" and the
  postcard is stamped in the band. "Hear it said" is the tutor's device voice,
  never a recording of the learner. Done is pinned in the footer, with
  "Practise this phrase" above it when a phrase is kept. Parts in
  `recap/RecapParts.tsx`, `recap/KeptPhraseCard.tsx` and `recap/FocusSheet.tsx`,
  rules in `recap/afterSessionView.ts`.
- Voice, name and reminder choices open on a modal sheet over their page.
  Choosing updates the choice; Done closes it. Hear is separate from choosing.
- Paid amounts come from the catalogue and prices from the store. A room that
  runs out of minutes opens the central plans wall. Purchase success needs a
  freshly confirmed entitlement.
- French carries its language and sits larger than its English gloss. One
  primary pill per door, followed by quiet secondary actions.

### Onboarding and first arrival

The onboarding flow follows the approved
[Figma flow](https://www.figma.com/design/sjAwoGinWQKvhGrWbgMO18?node-id=58-364);
release holds live in the [change plan](docs/changes/bold-rhythm.md). Its
colours are the B pastels and colours above, reached through the
`boldRhythm` alias table, and its type is `boldType`, which A2 folds into the
one scale.

**Direction B rebuild (2026-10-21, UI-008, artboards B-OB-Welcome, B-Question,
B-OB-Q2 to Q6, B-OB-Plan, B-OB-Tutor, B-OB-Ready, B-OB-FirstScene,
B-OB-Consent).** Onboarding stays pinned light (founder decision): the parts in
[BOnboardingParts.tsx](apps/mobile/src/onboarding/BOnboardingParts.tsx) read
`useB()`, which resolves to `b.light` outside the main appearance provider.

- **Welcome:** the brand page with the canvas friends drawing on a sun disc,
  confetti and three French speech bubbles; "A little French." with "A bigger
  world." in sun (40/800), three deep-blue promise chips and the 60 sun button
  with its pressed edge. The 390-wide stage scales about its middle on a
  narrower screen so every bubble stays on it at 320 (`welcomeStageScale`,
  F921). Below 700pt of usable height every onboarding and account page
  scrolls its footer after the content instead of pinning it
  (`footerInScroll` in `responsiveLayout.ts`).
- **Questions:** each page bleeds a band under the clock (bottom corners 48):
  the 6-point progress bar and "n of 6", then a 156 halo and its canvas
  drawing. Reason is sun with voice-chat, interests brand with phrasebook,
  level mint with watering-plant, confidence sun with coffee-break, time brand
  with clock-calendar, focus mint with star-jar. Answer rows are white, radius
  18, min-height 64 (58 on the reason page, which carries the small icon
  drawings and no sublines); a chosen row fills brand with a sun tick disc, or
  a rounded sun square for interests, which are checkboxes.
- **Plan:** a sun band with map-route and the learner's answers as white chips;
  then the five stages with the learner at their starting point (Starter, or
  Basics or Everyday from the level answer, with a quiet 44-point Skip ahead
  link at Basics), the first three scenes and the blue How it works card.
- **Tutor:** a brand band with the canvas orb (never a face); six white voice
  rows, the chosen one brand, each with a 44 speaker. Hearing never chooses.
- **Before we start:** a brand band with the orb; an info card with three
  tinted-disc rows (AI, microphone, what is kept), then the optional choices as
  50 by 30 switches, off by default.
- **First scene and Save your plan:** a sun band with the café table and a
  brand band with the star jar.

The artboards' back discs hold a Back chevron (`RoundButton kind="back"`, 44 px)
on every setup step after the first: the questions, the plan, the tutor and
"Before we start". The welcome keeps its place empty. Browser Back steps back
on web, and platform back still goes back. This supersedes F352's "no visible
previous control" (2026-10-29, product review LR-13, F915). "Before we start"
also offers "Create an account first", and the signed-in first scene offers
"Look around first" under Start speaking; both land on Home with no scene
started. Bands read the top
inset from the onboarding frame (`useOnboardingTopInset`), and the status bar is
light on blue bands and dark on sun and mint.

The original illustration family is 127 local SVG layers exported from Figma,
with provenance and hashes in
[manifest.json](apps/mobile/assets/c2/manifest.json), composed by
[C2Scene.tsx](apps/mobile/src/onboarding/motion/C2Scene.tsx) through
`motion/drive.ts`. Screen activity, `SceneActivity`, AppState and live Reduce
Motion control the clock; unknown motion preference shows still art. Plan art
pauses while its edit sheet is open.

Page changes use the shared interruptible 300 ms fade and slide with one
advancement lock. Progress fills four route-derived stages. Sign in, the account
welcome and Today have no onboarding strip. Welcome to Luvani is a still page
with an explicit Continue; only its logo ring turns, after 800 ms, over 8.8
seconds, and the page never dismisses itself.

The tutor is drawn only as the orb. There is no face anywhere in this app and
no initial either: the monogram is the learner's mark, never the tutor's.

Every live tutor surface uses the shared room: a soft blue and lavender orb
above tutor and learner bubbles, a transcript control, a composer in typing
mode, and a compact Speaking/Typing control beside End session. Focus or a
visible keyboard hides the mode and end controls. Tapping the composer reveals
the latest sent learner bubble and keeps it above the composer through keyboard
changes; a manual scroll takes control, and reading older lines offers Jump to
latest. Practice support starts closed and opens only on the learner's tap. A
text-only grant cannot turn on speech. A tutor leaving an otherwise connected
room shows the existing connection failure and keeps an earned recap. See
[live voice](docs/LIVE_VOICE.md#c2-room-presentation).

An earned first session ends on a blue Well done page with a celebrating cloud
and one confetti burst, then an achievements page. Counts, phrases and
completion claims come from saved records; a partial session stays calm, and
opening a streak page awards nothing. Terms and Privacy notices come before
Start practice, Create account and repair Continue. The 13+ declaration is not
age verification. Before we start keeps the AI notice and retention summary on
the main page. When anonymous live admission is off, the same layout offers
Create account to start, an existing-account link and retry; the answered plan
and chosen tutor survive account and Back detours. See the
[onboarding contract](docs/ONBOARDING.md#account-handoff-when-guest-live-is-unavailable).

### Paywall and account

Paywalls and their states, Profile, Settings, Learning preferences and
Subscription use the B tokens through the `mainApp.light` aliases and Outfit.
The single action is the primary pill. The Yearly/Monthly switch sits on a
lavender track with the chosen segment white. The trial page (F932, founder
decision 6, 2026-10-29) is titled for the plan's first week ("Your first week
with Core"; a trial that is not seven days says its days). The route through
the charge day comes straight after the offer line and before the period
switch, so it stays above the pinned footer on a 375x812 phone
(`wallLayout.test.ts` budget). One scene, `place-cafe-counter` at the shared
`Illustration`'s own small fit, leads the page only on a screen tall enough to
hold it as well (`trialScenePlace`, iPad-sized today); on a phone it follows
the plan line, after every fact. The route is in the map motif with no
glyphs: a 2pt brand-blue line at 35% opacity joins 16pt stops. Today is a
filled sun dot, the week's learning line a 10pt open ring with no title, the
reminder or cancel day an open brand ring, and the charge day a filled brand
dot. Nothing on it animates beyond the shared stagger. The standard page has
no art. The billed amount
is the most prominent price, and a reminder line appears only when a reminder
is really scheduled. Text links use the brand blue; destructive labels and the
purchase-failed title use `danger`.

- Subscription timelines use real store trial eligibility, duration and local
  prices. Restore, terms, privacy and a clear exit stay visible.
- Profile, Settings, tutor memory and their sheets keep their existing
  confirmations, validation and operation owners.


## Colour

Bright Luvani: one warm paper ground, white cards, one deep ink, four
saturated colours that each lead a screen or report the tutor's state, and four
soft pastels for illustrated cards. The 19 October 2026 consolidation folded the
C2 and Luvani-theme duplicates into these values: their muted text is `inkSoft`,
their borders and the old hairline are the one `line`, and the C2 sand is
`inset`. Every raw value lives in `apps/mobile/src/palette.ts`, which
imports nothing so that `palette.test.ts` can hold it to a contract. `theme.ts`
composes its tokens from there and carries no raw hex of its own, and no other
source file writes one either. The tables below are that palette, read back out
of the code: `palette.test.ts` fails if this document and the export disagree on
a single value, or if either names a token the other lacks.

The contract has three floors. Words clear 4.5 against whatever they sit on. A
mark that reports state clears 3. Two colours that mean different things stay a
Delta-E of 30 apart, so neither reads as the other.

### Paper and ink

One ground, one white, one ink, one soft ink and one hairline. B has no pressed
wash, no third ink and no second hairline, so the old names that asked for one
(`groundDeep`, `inkFaint`, `lineOnCard`) are aliases of the one B value until
their screens move. `inset` is the recessed well inside a white card (a track,
a quiet field), and `inkOnPastel` is the secondary line on a pastel. `skeleton` is new: loading blocks, and the one fill the
first three rungs share. `field` arrived with Stage 2: the border of an input
and the ring of an unchosen option, a mark and never words.

| Token | Value | Role |
|---|---|---|
| `paper.ground` | `#FFF6E9` | The page. Every working screen sits directly on it |
| `paper.skeleton` | `#EFE6D6` | Loading blocks, and the rung fill |
| `paper.groundDeep` | `#EFE6D6` | Alias of `skeleton` until Stage 6 |
| `paper.card` | `#FFFFFF` | Cards and tiles. White, no hairline, no shadow |
| `paper.ink` | `#16123A` | Primary text, the primary button, the dark live ground |
| `paper.inkSoft` | `#5C5A74` | Secondary text on paper or white, never on a colour |
| `paper.inkFaint` | `#5C5A74` | Alias of `inkSoft`: counts and placeholders are words |
| `paper.line` | `#F0E6D6` | The one hairline, for decorative dividers only |
| `paper.lineOnCard` | `#F0E6D6` | Alias of `line` |
| `paper.inset` | `#F5EEE2` | A recessed well inside a white card, never on the ground |
| `paper.inkOnPastel` | `#4A4766` | The secondary line on a pastel (6.5 or more on each) |
| `paper.onInk` | `#FFFFFF` | Text and icons on a filled ink, blue or coral control |
| `paper.field` | `#8A8499` | The 1.5pt input border and the unchosen option ring. A mark, never words |

Ink clears 16.6 on the ground, 17.8 on a card and 14.4 on the skeleton. Soft
ink clears 6.2 on the ground and 6.6 on a card. The card lifts off the ground by
a Delta-E of 7.9, the hairline sits 5.8 off the ground and 12.3 off a card, and
the skeleton 5.9 off the ground. The hairline is decorative and never the only
edge of a control. Soft ink clears 5.8 on the inset. The field border clears 3.6 on a card, the
floor for a mark. Every input border, choice outline and unchosen radio ring takes `field`
(`c.field` in onboarding, `t.field` on themed screens), in both modes: inputs, choice and
token tiles, filter chips, option cards and bordered icon buttons alike. `controls.test.ts`
measures them against the card and the ground, and scans every source file by contrast,
not by name: a full `borderColor` on any token under 3:1 on both the card and the cream
(`line`, `ring`, `periwinkle`, `sun`, `butter` and the like) fails unless it is on the
test's commented list of decorative borders (a progress stop, a rung bullet, day dots,
the stat rules, journey nodes ahead) (F921).

The keyboard focus ring is `FOCUS` in theme.ts: a 2pt `paper.ink` outline 2pt clear of
the control, with a `paper.card` white halo filling the gap. No single colour clears 3 on
every ground, so the ring is two-tone and one part always does: ink on cream (16.6), a card
(17.8), sun (11.6) and mint (9.0); white on the dark ground (18.4), the dark card (15.5),
blue (7.9) and coral (4.7). `controls.test.ts` measures all eight. One web rule, installed
once by `keyActivation.ts` from components.tsx, draws it on `:focus-visible` only, so a
mouse click stays ringless. The rule takes every keyboard-reachable element
(`[tabindex]` other than -1, `a[href]`, `button`), so every Pressable and the tab bar carry
it without opting in. Text fields (`input`, `textarea`, `select`) draw their own focus and
are left out, as is a heading focused by script (tabIndex -1). Only a text field may reset
its outline inline; `controls.test.ts` fails on any other. The outline follows the control's corner: `Press` gives
its focusable frame the radius of the surface it draws, so a pill's ring is a pill. An empty ring or
disc that marks an open, ahead or not-yet item is a state mark, not decoration, and takes `field`
too (WCAG 1.4.11). `field` clears 3 only on the card, the cream and the dark grounds: it is
under 3 on skeleton (2.90), lavender (2.99), dark butter (2.97), sun (2.34) and mint (1.82), so a
state mark on those grounds needs another token, measured on its real ground. A mark on another
ground declares it in `controls.test.ts` (the live goal rings on `violetDeep`: sun for now,
`onBrandSoft` for later). The halo is a box-shadow, so a control with its own shadow
gives it up while it holds keyboard focus, and only then.
`AccountField` and the live-room composer draw their own focus. On the web, Space chooses a radio, checkbox, tab or switch built on
`Press` or `Chip`; Enter is react-native-web's own (F927). A `PillButton` or `Press`
given `disabledReason` stays in the tab order while disabled, says it is off and why,
and ignores the press.

### Four colours

One colour leads a screen at most; the rest is paper, white and ink. What may
sit on each is fixed, and the other way round is a forbidden pair: no white on
sun or mint, no ink on blue or coral, and no soft ink on any colour.

| Token | Value | Text on it |
|---|---|---|
| `colour.blue` | `#3B2FE0` | White (7.9). The brand: onboarding, the next-scene card, the selected tab |
| `colour.coral` | `#D63A22` | White only (4.7), never below 14pt. The tutor speaking, the recap cover |
| `colour.sun` | `#FFC93C` | Ink (11.6). Thinking, the plan, the focus sound |
| `colour.mint` | `#2FD18B` | Ink (9.0). Your turn, a can-do earned, a done tick |
| `colour.bluePressed` | `#2A20B0` | White (10.9). A blue control under a finger |
| `colour.mintWash` | `#D4F5E5` | Ink or `mintWords`. A pale wash behind a done or earned state |
| `colour.mintWords` | `#1F7A52` | Green words: 5.3 on white, 4.5 on `mintWash`. The only green that letters text |
| `colour.ring` | `#D9CFE9` | No words. A decorative ring or track, 1.5 on white, so never the only edge of a control or a mark that means something |
| `colour.violet2` | `#5A50EA` | White only (5.6). A chip ground on a blue card. `onColour.blue` is 4.4 on it, so it never sits behind that text |

Where the artboards write a near twin of `onColour.blue` for the soft line on
blue, the app uses `onColour.blue` itself, so there is one value, not two.

### Pastels

Four soft grounds for illustrated Explore cards and gentle section cards. They
never carry a primary action. Words on them are ink; a secondary line is
`inkOnPastel` (7.1 on lavender, 7.3 on butter, 6.5 on peach and on sage). The
onboarding answer cards use the same four through `boldRhythm`.

| Token | Value | Role |
|---|---|---|
| `pastel.butter` | `#FFE8AB` | Butter card |
| `pastel.lavender` | `#E9E3FA` | Lavender card, and the paywall's switch track |
| `pastel.peach` | `#F7D8C7` | Peach card |
| `pastel.sage` | `#D4E2D7` | Sage card |

### Streak celebration

The earned streak screen has a scoped darker green ground, warm original flame
layers and cream summary. Text and the completed-day check use the same navy
ink; these pairs clear the text contrast floor. Flame layers and grounding shadow
are decorative.

| Token | Value | Role |
|---|---|---|
| `streakCelebration.ground` | `#1CB982` | Earned streak screen |
| `streakCelebration.flame` | `#EE6031` | Outer flame |
| `streakCelebration.orange` | `#FF9539` | Inner orange layer |
| `streakCelebration.gold` | `#FFD45A` | Inner golden layer |
| `streakCelebration.tipHighlight` | `#FFF0B6` | Tip highlight |
| `streakCelebration.coreHighlight` | `#FFF6D4` | Core highlight |
| `streakCelebration.shadow` | `#146B55` | Decorative grounding shadow |
| `streakCelebration.cream` | `#FFF6E9` | Summary (aliases `paper.ground`) |
| `streakCelebration.ink` | `#16123A` | Text and check (aliases `paper.ink`) |

### On a colour ground

The words on each ground and the secondary line under them are fixed per
ground, so a part set on colour never chooses. `textOn` is the words: white on
blue and coral, ink on sun and mint. `onColour` is the secondary line, a meta
line or the English under a French line, because soft ink is never set on a
colour; coral has one text colour and takes white, and `ink` is the live
session's dark ground. Every one is words and clears 4.5.

| Token | Value | On |
|---|---|---|
| `textOn.blue` | `#FFFFFF` | Blue, 7.9 (aliases `paper.onInk`) |
| `textOn.coral` | `#FFFFFF` | Coral, 4.7, never below 14pt (aliases `paper.onInk`) |
| `textOn.sun` | `#16123A` | Sun, 11.6 (aliases `paper.ink`) |
| `textOn.mint` | `#16123A` | Mint, 9.0 (aliases `paper.ink`) |
| `onColour.blue` | `#E4E1FF` | Blue, 6.2 |
| `onColour.coral` | `#FFFFFF` | Coral, 4.7: white is coral's only text colour (aliases `paper.onInk`) |
| `onColour.sun` | `#3E3A56` | Sun, 7.0 |
| `onColour.mint` | `#3E3A56` | Mint, 5.5 |
| `onColour.ink` | `#C9C6DE` | Ink, 10.7 |

The story segments draw the done bars in the ground's `textOn` and the pending
bars in `segmentPending`, a decorative tint of the ground that says nothing on
its own: the segments are one element to a screen reader, "Step 2 of 6".

| Token | Value | Pending bar on |
|---|---|---|
| `segmentPending.blue` | `#7F78EB` | Blue |
| `segmentPending.coral` | `#E47F6F` | Coral |
| `segmentPending.sun` | `#D0A43C` | Sun |
| `segmentPending.mint` | `#2AAB7B` | Mint |
| `segmentPending.paper` | `#F0E6D6` | Paper: the one hairline (aliases `paper.line`) |

`lilac` belongs to the flat illustrations and to nothing else, as
ILLUSTRATIONS.md allows it. `palette.test.ts` walks the source: the token is
spelled only in `palette.ts`, `theme.ts` and the files under `src/art/flat/`.

| Token | Value | Role |
|---|---|---|
| `lilac` | `#B9A7FF` | A fill inside the flat illustrations only |

### Ink identity, one highlighter

The primary action and the labels are ink, and `accent.label` equals
`accent.primary`. `accent.brand` is the blue, pinned to `colour.blue` so a second
brand cannot creep in, and held a Delta-E of 30 from every orb state, the
highlighter, the rung fill and the tutor's mark. The chartreuse is one pen,
`highlight`, legal in exactly two places: the `Highlight` band behind a French
line and the `LevelPath` "you are here" stop. The brand mark, Hum, carries none
(see Brand mark and launch). At most one per screen, always under ink, and never
the ground of a panel, tile, avatar, tab, title, card or button.

`accent.feature` is retired. `palette.test.ts` refuses the alias in the palette
and any use in production source, with no transitional allowances.

| Token | Value | Role |
|---|---|---|
| `accent.primary` | `#16123A` | The one ink pill (aliases `paper.ink`) |
| `accent.label` | `#16123A` | Labels (aliases `paper.ink`) |
| `accent.brand` | `#3B2FE0` | The brand blue (aliases `colour.blue`) |
| `highlight` | `#D8FF54` | The highlighter: a band behind a French line and the "you are here" stop |

Ink clears 15.5 on the highlighter and soft ink 5.8. The highlighter stays a
Delta-E of 30 from every signal, orb state, the rung fill, the ground and the
card, so it never reads as a state, a support level or the page.
`palette.test.ts` walks the source: the hex lives only in `palette.ts`, the
token is spelled only in `palette.ts`, `theme.ts` and `components.tsx`, and
inside `components.tsx` only within `Highlight` and `LevelPath`.

**An accent is typographic; a signal is a mark.** A label, a chip, or a
drawing's one solid fill may take the accent. A dot, a ring, or anything
reporting state never may.

### Signals: words in ink, and one mark

B carries meaning in words and puts colour only on marks. The two signals that
letter words, a sound that is working and something to change, are the ink
itself, so they clear the text floor by being ink. The tutor's coral only ever
marks the orb, so it is held to the 3 floor for a mark (4.4 on the ground, 4.7
on a card) and its caption is ink. It stays a Delta-E of 30 from ink, the rung
fill, the ground and the card.

| Token | Value | Role |
|---|---|---|
| `signal.good` | `#16123A` | A sound that is working, in ink (aliases `paper.ink`) |
| `signal.correspondance` | `#16123A` | Something to change, in ink (aliases `paper.ink`) |
| `signal.live` | `#D63A22` | The tutor's voice, a mark and never words (aliases `colour.coral`) |

Earned marks use a mint fill with an ink glyph. The sound judgement remains
words in ink; colour never substitutes for its stated result.

### The voice circle

Coral, the tutor is talking; mint, your turn; sun, it is thinking; ink, ready to
be tapped. TutorIntro teaches these states in words and never by colour name,
because the glyph and the caption carry the state for a learner who cannot tell
the colours apart. The three lights stay a Delta-E of 30 from each other and
from the rung fill.

Mint and sun are far too light to be a mark on paper (1.85 and 1.43), so the
fill is never the only signal. The orb is SNIPPETS' two rings and a core in the
state colour, and every state carries one mark in the core: the seven voice
bars while the tutor speaks, a microphone whenever it is your turn or the room
is getting ready, three dots while the tutor thinks. The mark and the embedded
status are in the colour `onOrb` pairs with the fill, held to the 4.5 floor for
words on it: white on coral 4.7, ink on mint 9.0, ink on sun 11.6, white on ink
17.8. The coral and the ink ready core still clear 3 on the ground. Below 64 the
rings are too fine to read, so the tutor mark and the tutor card draw the core
alone.

| Token | Value | Caption / role |
|---|---|---|
| `orb.speaking` | `#D63A22` | Listen: the tutor is speaking (aliases `colour.coral`) |
| `orb.yourTurn` | `#2FD18B` | Speak: your turn (aliases `colour.mint`) |
| `orb.thinking` | `#FFC93C` | One moment: the tutor is thinking (aliases `colour.sun`) |
| `orb.ready` | `#16123A` | Tap to talk: the untapped control (aliases `paper.ink`) |

| Token | Value | The glyph on |
|---|---|---|
| `onOrb.speaking` | `#FFFFFF` | Coral: white bars and status |
| `onOrb.yourTurn` | `#16123A` | Mint: ink bars and status |
| `onOrb.thinking` | `#16123A` | Sun: ink bars and status |
| `onOrb.ready` | `#FFFFFF` | The ink ready orb: its white microphone and status. SNIPPETS draws ready as ink rings and an ink core with a white mic, so it stays white |

Ink is not a fourth traffic light. A closed microphone waiting to be tapped is
the primary control of the whole product, so it takes the primary colour exactly
as the primary action does, and it changes to a state colour when the orb
reports state.

**The living orb** (come alive, October 2026). Inside a conversation room the
orb answers the room's real audio, in the same state colours and the same
drawing, through layers that move by transform and opacity only and are decided
in `tutor/orbLayers.ts`. While it is the learner's turn, two rings behind it
swell with their real microphone level (`OrbLevelRing`, the shared `LevelRing`),
and the word under it reads "Hearing you" once they have been heard for a
quarter second; the orb's accessible name keeps the state's own word, so a
screen reader is never told twice a sentence. While the tutor speaks, the seven
bars follow the tutor's voice band by band and the core grows a little with its
loudness (`LiveBars`, `OrbPulse`), and the breathing loop rests so the core never
moves two ways at once. While the tutor is really thinking, a sun segment of the
outer ring goes round once every 1.2 seconds (`OrbThinkingArc`). On the goal
tick that completes a scene the orb ripples once, two rings and eight dots in
the state colour (`OrbRipple`). A level that is not measured draws nothing new:
the orb keeps the loops above, so it never invents a voice. Every layer rests
behind another screen, with the app in the background, when paused and with
movement reduced (the arc then holds still and the ripple never plays). Outside
a room (the Tutor tab, the intro, the waiting screens) the orb is exactly the
drawing above. The lesson's Speak circle wears the same level ring.

### The rungs share one fill

A rung colour is a fill under an ink numeral, not a state mark, so it is held to
ink at 4.5 on the fill rather than to the mark floor against the ground. B puts
no further colours on the rungs: the first three share the skeleton fill under
an ink numeral (14.4), the words in `rungLabel` say which rung is which, and
rung four is plain ink under a white numeral, no line left to follow. The fill
sits 5.9 off the ground and 12.2 off a card, and a Delta-E of 30 from ink, the
tutor's mark, the three orb lights and the highlighter.

| Token | Value | Meaning |
|---|---|---|
| `rungColor[1]` | `#EFE6D6` | Echo, repeat after the tutor (aliases `paper.skeleton`) |
| `rungColor[2]` | `#EFE6D6` | Cued, choose a reply and say it (aliases `paper.skeleton`) |
| `rungColor[3]` | `#EFE6D6` | Prompted, say it in your own words (aliases `paper.skeleton`) |
| `rungColor[4]` | `#16123A` | Free, plain ink, no line left to follow (aliases `paper.ink`) |

### The six old tints stay retired

The pastels above are the only soft grounds. The six place tints of the
notebook era, their role tables and the tinted primitives stay deleted, and
`surfaceContract.test.ts` rejects them in production source.

### Shadow

One shadow: the soft lift, `shadow.lift` in `theme.ts`, under an illustrated
Explore card and nowhere else. It is offset 12 down, blurred 24, spread -16,
in ink at 0.45 (`liftInk` in `palette.ts`). `css` carries the same lift for the
web. This reverses the old no-shadow rule for that one card (DECISIONS.md,
19 October 2026). Every other card is flat white on paper; the live microphone
glow and the reviewed sign-in glow stay the only other shadows, and
`surfaceContract.test.ts` still refuses a shadow style anywhere else. The
selected glow is a ring layer, not a shadow. `theme.test.ts` holds the theme to
exactly one shadow token. Cards are never nested.

### Dark mode and the B tokens (UI-008)

Dark mode is on for the main app (DECISIONS.md UI-008, 20 October 2026).
Screens read colour through `useB()` (`main/bTheme.tsx`, re-exported by
`main/MainAppearance.tsx`), which returns `b.light` or `b.dark` with the mode,
and build their sheets with `useThemedStyles(make)`, which builds each sheet
once per mode. `b.light` is read off the canvas artboards and equals the paper,
colour and pastel values above, so nothing pinned light moved by a pixel. `b.dark`
is the Figma page "M3 Reviewed main app, Dark" (file sjAwoGinWQKvhGrWbgMO18,
node 307:364): the M3 ground, surface and inset; pastel tiles become its tints
(butter to ochre, lavender to plum, peach to rose, sage and the mint wash to
teal); the yellow hero becomes the M3 hero with a gold button, ink words on the
button and cream words on the card; the ink primary becomes violet; links become
the M3 periwinkle. Violet cards, the sun, the mint and the art stay as they are.
The tab capsule is ink in both modes (Figma `C2/Main2/Navigation`, 292:1103).
In dark it takes a 1.5pt lilac rim `b.tabRim` `#65599A` (3.0 on the ground) and
no shadow, by the founder's choice of 7 November 2026. The lifted selected cell
is 3.6 on the ink. The saved-phrase toast's ink pill differs: it has a 1.5pt
`b.dark.line` (`#514967`) edge in every mode, because the celebration host
cannot read the mode, where `b.tabRim` is dark-only (UI-022).

The live room (UI-014) keeps the brand blue in both modes. Its notebook, dock
and sheets take the theme ground (`#151127` in dark), with cream words (17.2:1),
soft lilac English and older lines (10.3:1), and margin fixes on the dark
lavender (12.3:1). The learner's sun mark with ink words (11.6:1) and the white
cloud mic (18.4:1 on the dark sheet) are the same in both modes.
`palette.test.ts` holds every text pair in both modes to 4.5 and every mark to 3.
The founder's dark marks of 6 November 2026 lifted four dark tokens. The primary
pill, the selected tab and `brandMark` (stage discs, rings, selected fills) are `#6357F2` (white 5.0 on it, 3.7 on the ground, 3.1
on the card), with a `#5549E8` lip. The hero button is the softer sun `#E8B53A`
(ink 9.4 on it, 9.7 on the ground). Mint words are `#2ABB7E` (7.5 on the ground,
6.3 on the card, 4.6 on the teal wash). The selected tab glyph keeps the full sun,
because the softer one is 2.7 on the lifted cell. `textColour.test.ts` refuses a
`<Text>` styled only by a `type` role, which draws black on a dark card.

**Pinned light until rebuilt.** A screen follows the device only once it is
rebuilt to its artboard in both themes. `nav/darkReady.ts` exports `DARK_READY`,
empty to start; each rebuild step adds its route. Both navigators wrap every
screen through `screenLayout` in `RouteTheme`, which renders `<PinLight>` for a
route not in the set; the tab bar, the scene ground, the container theme and
the status bar follow the focused route the same way. `ALWAYS_LIGHT` holds the
first scene, which stays light whatever `DARK_READY` says (the paywall left it
for `DARK_READY` with its dark variant).
Since 2026-10-21 (step 12b) every other signed-in route is in `DARK_READY`. The
screens with no artboard (the live room's waiting, error and recap pages, the
lesson, Learning preferences, Subscription, Tutor memory, Friends, the phrase,
conversation and practice libraries, Week wrapped, Postcards, Real moment,
Scenes, the sound pages, the daily pages, the goal step, the tutor intro and
the legal pages) were converted to the tokens with layout and copy unchanged.
The public legal pages set Outfit from the same site, at the app's type sizes
(UI-022).
What keeps a fixed value on purpose: the live room and Walk mode grounds, the
blue and mint pages with their white words, the transcript bubbles (lavender and
violet, drawn the same on the blue room), the invitation QR code (ink on white
so a camera reads it), the mint panels' ink words and the voice circle's fills.
Onboarding, sign up and the launch are mounted under `<PinLight>` in `App.tsx`
and sit outside the one `MainAppearanceProvider`. The shared parts in
`components.tsx` and `layout.tsx` read the theme; parts on a colour ground
(blue, coral, sun, mint, the white pill on blue) keep their values in both modes.

**Canvas art.** The 22 drawings the artboards use are in
`apps/mobile/assets/b-art/` (`svg/<name>.svg`, `manifest.json` with each root size,
sha256 and canvas blob, and `svg.json` inlined), drawn by
`<BArt name width height? />` (`src/art/BArt.tsx`) through `SvgXml`, with each
copy's definition IDs namespaced and the drawing hidden from screen readers. Art
is drawn unchanged in both modes. `art/bArt.test.ts` pins the set at 22.

| Token | Value | Role |
|---|---|---|
| `b.light.ground` | `#FFF6E9` | The page |
| `b.light.card` | `#FFFFFF` | Cards, sheets, the white disc |
| `b.light.inset` | `#F5EEE2` | A recessed well inside a card |
| `b.light.line` | `#F0E6D6` | The one hairline |
| `b.light.text` | `#16123A` | Words and marks on the ground and cards |
| `b.light.muted` | `#5C5A74` | Secondary words |
| `b.light.secondary` | `#4A4766` | Secondary words on a tint |
| `b.light.field` | `#8A8499` | Radio ring, input border, switch-off track. A mark |
| `b.light.skeleton` | `#EFE6D6` | Loading blocks, pressed wash, disabled fill |
| `b.light.brand` | `#3B2FE0` | Blue cards, selected states, the select ring |
| `b.light.brandMark` | `#3B2FE0` | The brand blue as a small mark: a stage disc, a ring, a selected fill |
| `b.light.brandPressed` | `#2A20B0` | A pressed blue control |
| `b.light.onBrand` | `#FFFFFF` | Words on blue |
| `b.light.onBrandSoft` | `#E4E1FF` | Soft words on blue |
| `b.light.violet2` | `#5A50EA` | Chip ground and decor on a blue card |
| `b.light.violetDeep` | `#2E24B8` | Live controls, Welcome chips |
| `b.light.periwinkle` | `#B9A7FF` | Dashed accent borders, confetti |
| `b.light.ring` | `#D9CFE9` | Empty rings, dashed borders. Decoration only |
| `b.light.sun` | `#FFC93C` | Sunshine accents |
| `b.light.mint` | `#2FD18B` | Done ticks |
| `b.light.mintWash` | `#D4F5E5` | The success panel |
| `b.light.mintWords` | `#1F7A52` | Success words |
| `b.light.onMint` | `#16123A` | The tick and the star stroke on a mint disc (B-Today, 2026-10-20) |
| `b.light.coral` | `#D63A22` | The tutor speaking. A mark |
| `b.light.butter` | `#FFE8AB` | Butter tile |
| `b.light.lavender` | `#E9E3FA` | Lavender tile, the lock pill |
| `b.light.peach` | `#F7D8C7` | Peach tile |
| `b.light.sage` | `#D4E2D7` | Sage tile |
| `b.light.heroGround` | `#FFC93C` | The hero card |
| `b.light.heroText` | `#16123A` | Words on the hero |
| `b.light.heroCta` | `#16123A` | The hero button |
| `b.light.heroCtaText` | `#FFFFFF` | Words on the hero button |
| `b.light.heroChip` | `#FFFFFF` | A chip on the hero |
| `b.light.primary` | `#16123A` | The one primary pill |
| `b.light.onPrimary` | `#FFFFFF` | Words on the primary pill |
| `b.light.primaryLip` | `#000000` | The 4pt lip under a drill's primary pill (UI-016); decorative |
| `b.light.lipPaper` | `#EFE6D6` | The paper lip under a LipTile and an unchosen Choice (`lip.paper`, UI-023); decorative |
| `b.light.lipBlue` | `#2A20B0` | The lip under a chosen Choice (`lip.blue`, UI-023); decorative |
| `b.light.quiet` | `#F5EEE2` | The quiet secondary button and chip |
| `b.light.link` | `#3B2FE0` | Links and the lock mark |
| `b.light.avatar` | `#16123A` | The avatar disc |
| `b.light.onAvatar` | `#FFFFFF` | The avatar initial |
| `b.light.scrim` | `#16123A` | The sheet scrim, at 0.4 |
| `b.light.danger` | `#C2341F` | A destructive action |
| `b.light.tabCapsule` | `#16123A` | The tab bar capsule |
| `b.light.tabRim` | `#16123A` | The capsule rim, the capsule itself in light, so none shows |
| `b.light.tabSelected` | `#3B2FE0` | The selected tab cell |
| `b.light.tabGlyphSelected` | `#FFC93C` | The selected tab glyph |
| `b.light.tabLabel` | `#FFF6E9` | Tab labels and unselected glyphs |
| `b.light.hint` | `#7E8AFF` | The Hint bar of the help legend (B-ThenNow); a mark |
| `b.light.sunDeep` | `#E0A800` | The half arc of an ability practised with help (B-Journey); a mark |
| `b.light.stageTrack` | `#EFE7F9` | The five-stage track behind the nodes (B-Journey) |
| `b.light.peachSoft` | `#FCEADF` | The art panel inside the peach Postcards tile (B-Journey) |
| `b.light.peachTrack` | `#7B7385` | Pending step bars on the peach drill band: 3.4 on peach in both modes, 3.9 (light) and 3.2 (dark) against the done bars (text). A mark, never words |
| `b.light.lavenderSoft` | `#F5F1FE` | The art panel inside the lavender Badges tile (B-Journey) |
| `b.light.orbRing` | `#4A3FE6` | The live room's outer orb ring and the mic's rim on blue (B-Live); a mark |
| `b.light.haloSun` | `#FFE08A` | The halo behind a question's drawing on a sun band (B-Question; onboarding is pinned light); a mark |
| `b.light.haloMint` | `#8BEBC0` | The halo behind a question's drawing on a mint band (B-OB-Q3); a mark |
| `b.light.sunShadow` | `#C99400` | The pressed-edge shadow under the welcome's sun button (B-OB-Welcome); a mark |
| `b.light.mark` | `#3B2FE0` | A selected mark on the paywall: chosen-plan border, radio, benefit tick; never words (2026-10-21 UI-008) |
| `b.light.onMark` | `#FFFFFF` | The dot inside a filled mark radio |
| `b.light.onSun` | `#16123A` | The ink glyph on a sun disc (the paywall's trial timeline) |

| Token | Value | Role |
|---|---|---|
| `b.dark.ground` | `#151127` | The page |
| `b.dark.card` | `#25203D` | Cards, sheets, the white disc |
| `b.dark.inset` | `#302A48` | A recessed well inside a card |
| `b.dark.line` | `#514967` | The one hairline |
| `b.dark.text` | `#FFF6E9` | Words and marks on the ground and cards |
| `b.dark.muted` | `#C6BED8` | Secondary words |
| `b.dark.secondary` | `#C6BED8` | Secondary words on a tint |
| `b.dark.field` | `#8A8499` | Radio ring, input border, switch-off track. A mark |
| `b.dark.skeleton` | `#302A48` | Loading blocks, pressed wash, disabled fill |
| `b.dark.brand` | `#3B2FE0` | Blue cards, selected states, the select ring |
| `b.dark.brandPressed` | `#2A20B0` | A pressed blue control |
| `b.dark.onBrand` | `#FFFFFF` | Words on blue |
| `b.dark.onBrandSoft` | `#E4E1FF` | Soft words on blue |
| `b.dark.violet2` | `#5A50EA` | Chip ground and decor on a blue card |
| `b.dark.violetDeep` | `#2E24B8` | Live controls, Welcome chips |
| `b.dark.periwinkle` | `#B9A7FF` | Dashed accent borders, confetti |
| `b.dark.ring` | `#514967` | Empty rings, dashed borders. Decoration only |
| `b.dark.sun` | `#FFC93C` | Sunshine accents |
| `b.dark.mint` | `#2FD18B` | Done ticks |
| `b.dark.mintWash` | `#233F41` | The success panel |
| `b.dark.mintWords` | `#2ABB7E` | Success words |
| `b.dark.onMint` | `#16123A` | The tick and the star stroke on a mint disc (B-Today, 2026-10-20) |
| `b.dark.coral` | `#D63A22` | The tutor speaking. A mark |
| `b.dark.butter` | `#493C2E` | Butter tile |
| `b.dark.lavender` | `#322B50` | Lavender tile, the lock pill |
| `b.dark.peach` | `#49333F` | Peach tile |
| `b.dark.sage` | `#233F41` | Sage tile |
| `b.dark.heroGround` | `#363064` | The hero card |
| `b.dark.heroText` | `#FFF6E9` | Words on the hero |
| `b.dark.heroCta` | `#E8B53A` | The hero button |
| `b.dark.heroCtaText` | `#16123A` | Words on the hero button |
| `b.dark.heroChip` | `#4A4170` | A chip on the hero |
| `b.dark.primary` | `#6357F2` | The one primary pill |
| `b.dark.onPrimary` | `#FFFFFF` | Words on the primary pill |
| `b.dark.primaryLip` | `#5549E8` | The lip under the dark primary: one step under the lifted blue (UI-016); decorative |
| `b.dark.lipPaper` | `#514967` | The dark paper lip: the dark line (UI-023); decorative |
| `b.dark.lipBlue` | `#5549E8` | The dark chosen lip: the dark primary lip (UI-023); decorative |
| `b.dark.quiet` | `#302A48` | The quiet secondary button and chip |
| `b.dark.link` | `#A79AFF` | Links and the lock mark |
| `b.dark.avatar` | `#302A48` | The avatar disc |
| `b.dark.onAvatar` | `#FFF6E9` | The avatar initial |
| `b.dark.scrim` | `#000000` | The sheet scrim, at 0.4 |
| `b.dark.danger` | `#FF9A85` | A destructive action |
| `b.dark.tabCapsule` | `#16123A` | The tab bar capsule |
| `b.dark.tabRim` | `#65599A` | The capsule's 1.5pt rim in dark |
| `b.dark.tabSelected` | `#6357F2` | The selected tab cell |
| `b.dark.brandMark` | `#6357F2` | The brand blue as a small mark on a card or ground: a stage disc, a ring, a selected fill. `brand` stays `#3B2FE0` as a page ground |
| `b.dark.tabGlyphSelected` | `#FFC93C` | The selected tab glyph |
| `b.dark.tabLabel` | `#FFF6E9` | Tab labels and unselected glyphs |
| `b.dark.hint` | `#7E8AFF` | The Hint bar of the help legend (B-ThenNow); a mark |
| `b.dark.sunDeep` | `#E0A800` | The half arc of an ability practised with help (B-Journey); a mark |
| `b.dark.stageTrack` | `#302A48` | The five-stage track behind the nodes (B-Journey) |
| `b.dark.peachSoft` | `#5A3F4C` | The art panel inside the peach Postcards tile (B-Journey) |
| `b.dark.peachTrack` | `#94869B` | Pending step bars on the peach drill band: 3.4 on peach in both modes, 3.9 (light) and 3.2 (dark) against the done bars (text). A mark, never words |
| `b.dark.lavenderSoft` | `#3D3560` | The art panel inside the lavender Badges tile (B-Journey) |
| `b.dark.orbRing` | `#4A3FE6` | The live room's outer orb ring and the mic's rim on blue (B-Live); a mark |
| `b.dark.haloSun` | `#FFE08A` | The halo behind a question's drawing on a sun band (B-Question; onboarding is pinned light); a mark |
| `b.dark.haloMint` | `#8BEBC0` | The halo behind a question's drawing on a mint band (B-OB-Q3); a mark |
| `b.dark.sunShadow` | `#C99400` | The pressed-edge shadow under the welcome's sun button (B-OB-Welcome); a mark |
| `b.dark.mark` | `#A79AFF` | A selected mark on the paywall; violet is 2.4 on the dark ground, under the 3.0 mark floor |
| `b.dark.onMark` | `#151127` | The dot inside a filled mark radio |
| `b.dark.onSun` | `#16123A` | The ink glyph on a sun disc (the paywall's trial timeline) |

The status bar style is a token too: `dark` in light, `light` in dark.

## Type

**Outfit** is the only face: every word on the screen, French and English
alike, in five cuts (Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold
800). It is OFL, committed in `assets/fonts/` with its licence and credited in
Acknowledgements; Fraunces and DM Sans have left the bundle. Weight and size say
what a line is, never a second face, and nothing is set in italics or in caps.
French keeps its own tokens by name, set in SemiBold, and the French line is
always the largest text in its block. All callers use the five canonical font names.

Sizes are points and scale with the OS reading size. Line heights are STYLE's
ratios rounded to whole points, and tracking is STYLE's em value at the size.
`theme.test.ts` pins every row below. It fails if the theme names a face
`App.tsx` does not load or the fonts folder carries one nothing loads, if the
French hero is smaller than the screen title, and if `frenchLg` is not larger
than a heading. Since 19 October 2026 the screen title is 34 at ExtraBold, the
same size as the French hero, and section heads are ExtraBold.

`boldType` is the onboarding's scale, kept as it is until A2 folds it into this
one; where a value differs it still wins on the onboarding screens.

| Style | Face / size | Use |
|---|---|---|
| `hero` | Outfit ExtraBold 112/95, -4.5 | The one giant number on a story or colour card, at most one per screen |
| `display` | Outfit ExtraBold 44/44, -1.3 | A headline on colour, or the centred Profile identity |
| `title` | Outfit ExtraBold 34/38, -0.6 | The title of a working screen |
| `eyebrow` | Outfit Bold 13/18 | Retiring (UI-023): no new eyebrow. Retired on Today, every drill stage and the shared parts; the rest go with each screen's redesign |
| `heading` | Outfit ExtraBold 20/25, -0.2 | Card titles and section heads |
| `cardTitle` | Outfit ExtraBold 20/25, -0.2 | The title of a card, the same style as `heading` |
| `frenchHero` | Outfit SemiBold 34/42, -0.3 | The French line that leads a screen (`fitHero()` steps 34, 30, 26 by length, from `heroFit`) |
| `frenchLg` | Outfit SemiBold 28/34, -0.3 | The French line that leads a card or scene (`fitDisplay()` steps 28, 24, 20 by length) |
| `french` | Outfit SemiBold 20/26 | French in lists, rows and thread bubbles |
| `frenchSm` | Outfit SemiBold 17/23 | French in a chip, where the phrase is a sample |
| `body` | Outfit Regular 17/25 | Sentences |
| `bodyStrong` | Outfit SemiBold 17/25 | A sentence that carries more weight |
| `label` | Outfit SemiBold 16/20 | Buttons and row titles, sentence case, no tracking |
| `button` | Outfit SemiBold 16/20 | Pill and outline lettering, the same style as `label` |
| `small` | Outfit Medium 14/20 | Metadata lines, captions, the English under a French line |
| `tabLabel` | Outfit SemiBold 12/12 | Unused since UI-008: the tab bar sets C2 `small` 13/18 (`boldType.small`) |
| `notation` | Outfit Medium 14/20, 0.4 | IPA: real notation, not mono-as-costume |

`bType` (UI-008, 2026-10-20) holds the direction B artboards' own sizes where
the scale above has no exact token. Explore and Scene preview added
`section21` (ExtraBold 21/26, a tab's section head), `section19` (ExtraBold
19/24, a pushed screen's section head), `bandTitle` (ExtraBold 28/31, the
scene band's title), `bold14` and `semi14` (the selected and resting filter
chip), `semi13` (a field label) and `bold12` (the small "Free sample" pill).
The live room, Recap, After a session and the Celebration (2026-10-21) added
`display40` (ExtraBold 40/44, the old result headline, no longer drawn), `ability34` (ExtraBold 34/37,
-0.4, the ability earned), `title30` (ExtraBold 30/33, the Recap band's title)
and `para17` (Regular 17/24, a sentence on a blue page).
Streak, Profile and Settings (2026-10-21) added `initial34` (ExtraBold 34/40,
the Profile avatar's initial), `name30` (ExtraBold 30/34, -0.3, the Profile
name) and `run52` (ExtraBold 52/56, -1, the streak's run on its band).
Today's sky (UI-015, 2026-10-31) added `stat24` (ExtraBold 24/26, the number
on a chunky stat tile).
Drill B v2 (UI-016, 2026-10-31) added `prompt23` (ExtraBold 23/29, the stage
prompt), `eyebrow800` (ExtraBold 13/18, the stage eyebrow, which no drill
stage draws since UI-023) and `sheet21` (ExtraBold 21/26, the answer sheet
headline).

### Roles (UI-023)

A screen picks what a line is, not a size. `theme.ts` `role` names each role
by the existing token it draws, and `theme.test.ts` pins every one:

| Role | Token | Size | What it is |
|---|---|---|---|
| `display` | `type.display` | 44 | A headline on colour, the Profile identity |
| `screenTitle` | `type.title` | 34 | The title of a working screen |
| `greeting` | `bType.greeting` | 34 | Today's "Bonjour, Name" in the sky |
| `stageTitle` | `bType.bandTitle` | 28 | A band's or centre stage's title |
| `section` | `bType.section21` | 21 | A tab's section head |
| `cardHeading` | `type.cardTitle` | 20 | The title of a card |
| `frenchLead` | `type.frenchLg` | 28 | The French line that leads a card or scene |
| `body` | `type.body` | 17 | Sentences |
| `meta` | `type.small` | 14 | The one meta line: time, place, the task, a gloss |
| `label` | `type.label` | 16 | Buttons and row titles |

- **The eyebrow rule.** A label above a heading either becomes the heading or
  joins the meta line under it. No new eyebrow is drawn, and the unslop scan's
  `eyebrow` rule holds the count so it cannot rise. The `eyebrow` row is
  retired on Today and every drill stage: a drill's task joins its meta line
  (`taskLine`, the tag, a full stop, then any line), and Today's scene place
  joins its time (`sceneHeroLine`).
- **Centre stage's title** is `stageTitle`, 28 (it was `title26`).
- **The hero title fits its column.** `fitTitle(text, column)` takes the first
  of 28, 24 and 20 whose estimated one-line width fits, else 20.
- **The greeting is the one text on Today that stops growing** (F957). It
  grows only as far as the hour word
  and its comma ("Bonjour," or "Bonsoir,") still fit its column, the band less
  its sides, the profile disc and the gap (`greetingColumn`, width minus 96),
  through `greetingMaxScale(width)`, and never below its own size. The name may
  still wrap under the word.

## Surfaces and controls

### Buttons

Built in A2 (UI-004, UI-005), all through `PillButton` in `components.tsx`.

- **Primary**: the ink pill, `PILL_HEIGHT` 54pt, `radius.pill`, white `button`
  label and an optional leading icon, on its 3pt lip (UI-023). One per door.
  `onboarding/BoldButton` stays on purpose (UI-023): it is the named alias of
  `PillButton` whose one addition is the wake glint, so a page that wakes with
  a glint says so by name; `onboarding/NextButton`
  keeps its own off face and hint but draws the same 54pt ink pill. The old
  `design="bold-rhythm"` prop is still accepted and does nothing.
- **Secondary**: `variant="secondary"`, a `SECONDARY_HEIGHT` 46pt white pill
  with ink words, or a pastel one with `pastel="butter|lavender|peach|sage"`.
- **Chip**: 36pt visible, with a 1.5pt ink outline; its touch target still
  reaches 44pt. Not a shared part yet: the chips in use are local to the
  conversation screens and move with their screens.
- **Quiet action**: one style, `GhostButton`, the underlined word (UI-023).
  It is tertiary, not the secondary pill. `OutlineButton` folded into it. At
  most one underlined word sits under a primary on Today; other screens reach
  that with their own redesigns.
- **Rows** open with a chevron and carry no action word of their own (UI-023,
  F954). The whole row is the one press.
- The wall's own CTA (`wall/WallParts`) still draws its own pill until the
  wall is recomposed.
- A pressed blue control darkens to `colour.bluePressed`. Corners follow the
  radius rule below.

### Radius rule (UI-023)

One scale in `theme.ts` `radius`, the same on every screen outside onboarding
and the tab bar, which keep their own sizes until their builds:

| Token | Value | Use |
|---|---|---|
| `pill` | 999 | Actions, capsules, circles, tracks and dots |
| `card` | 20 | Cards, bands, sheets and Today's hero |
| `tile` | 18 | `LipTile`, `Choice` and stat tiles |
| `field` | 14 | Inputs and small rounded squares (`chip`, `input` and `control` are its aliases) |
| `inset` | 12 | A chip or mark inside a tile or card |
| `mark` | 8 | A mark inside a field |
| `nib` | 4 | The floor: bubble tails and anything smaller |

- **Continuous corners.** A token corner is written `...corner.x`, which adds
  `borderCurve: 'continuous'` on iOS and nothing elsewhere (`continuous`). A
  partial corner, such as a band's bottom or a sheet's top, sets its own
  corners and spreads `...continuous` in the same style. Pills and circles take
  `radius.pill` with no curve.
- **Nesting.** An element sitting directly inside a token corner whose padding
  is 8 or less takes the outer radius minus the padding, never below `nib`
  (`Math.max(radius.nib, radius.x - padding)`). A halo outside an element is the
  reverse: the inner radius plus the margin. With more padding than 8 the inner
  element takes its own step from the table.
- **A literal radius is not drawn.** Zero, a square corner, is not a literal.
  `radiusSweep.test.ts` and the unslop scan's baseline hold the rule.
- **Lips.** A lip is a View under the face, never a shadow. The named colours
  are `lip` in `palette.ts`: `paper` (`#EFE6D6`, the skeleton), `peach` and
  `lilac` (the main art colours), `sun` (`#D0A43C`) and `blue`
  (`colour.bluePressed`). The B theme carries `lipPaper` and `lipBlue` for both
  modes, and `primaryLip` stays the ink primary's lip. The ink primary's lip is
  3pt, a tile's 4pt and a chip's 3pt; each sinks 2pt while pressed.

### Parts

The shared parts in `components.tsx`, drawn to the SNIPPETS.md parts. Every
screen picks the system up through them. A2 rebuilds the buttons and cards to
the targets above. The old primitives that screens still call are deprecated wrappers drawing
the new look, listed at the end, and they go with their call sites.

- **Press**: every tappable part below shrinks to 0.97 on the
  press spring while the finger is down, springs back on lift, and answers
  with a light impact or, for a choice, a selection tick (see Motion).
- **Card**: the one card (SNIPPETS card-white): white at the card radius, no
  hairline, no shadow, no outline, never nested inside another card.
  `tone="feature"` is deprecated and draws white; `journal` keeps the ground
  for the phrase card. `lift` adds the one soft lift (`liftStyle`), for an
  illustrated Explore tile only.
- **The card family (UI-023)** has two parts and one colour surface. A `Card`
  groups related things: flat, never nested, and it never holds a `LipTile`.
  A `LipTile` is anything pressed as a game button, a choice, an answer or a
  stat, and it stands on the ground. `ColourCard` is the one colour surface.
  A card is never the default container.
- **LipTile**: the raised tile. A face in its tone at `corner.tile` (18) on a
  4pt lip drawn as a View under it, never a shadow, sinking 2pt while pressed;
  the chip size is `corner.field` (14) on a 3pt lip. The lip is `lipPaper` by
  default and the caller may pass another named lip. Today's stat tiles, the
  drill answers, word chips, slots, grades and the held hero's Review door are
  `LipTile`s.
- **Ledger / LedgerRow**: how a list is drawn. The ledger rules a hairline
  above its first row and is a list to assistive tech; each row rules the
  hairline under itself. A row is one `Press` at 56pt with an optional 24pt
  ink glyph and no disc, an optional caps label, a title in `heading`, a gloss, an optional note on its
  own line, trailing meta, an earned state, and the faint chevron that says it
  opens. It names itself once, says disabled in soft ink rather than opacity,
  and grows rather than clips at the largest reading size.
- **PillButton**: the one button (see Buttons): the ink pill
  (`accent.primary`) with white lettering, 54pt, fully rounded, on a 3pt
  `primaryLip` lip by default (the `lip` prop overrides it; a disabled pill
  keeps the space but draws no lip); `tone="white"
  is the white pill with ink lettering on a blue or coral ground. The returning
  sign-in form uses `tone="brand"` for its purple primary action; compact
  provider pills retain the touch floor and wrap their labels.
- **GhostButton**: the one quiet action (UI-023). SNIPPETS' link-text, an
  underlined ink word at the touch floor (white on blue and coral, which the
  caller passes), never a box, so nothing competes with the one pill.
  `OutlineButton` folded into it.
- **OptionCard** is gone (UI-016, 2026-10-31). Drill answers are `LipTile`s.
- **Field, TabBar, ProgressDots**: inputs are white, 56 tall, with a 1.5
  `paper.field` rule that turns ink on focus, and a secure field carries a 44pt
  **Show / Hide** at its trailing edge so a password is not typed blind; the
  label above is small ink at SemiBold. `TabBar` is SNIPPETS' segmented: a sand
  track with a white chosen segment, ink at Bold on the chosen word and soft ink
  at SemiBold on the rest, never ink capsules. Each segment stays at the 44
  floor, presses as a choice, can stand with nothing chosen, names its group for
  a screen reader and says which segment is selected on the web as well as on a
  device. `ProgressDots` is SNIPPETS' story segments: equal bars, the done ones
  in the ground's words colour and the rest in `segmentPending`, read once as
  "Step 2 of 6".
- **Label**: the meta line a card may carry: small, soft ink, sentence case.
- **Tab bar** (UI-008, 2026-10-20, Figma C2/Main2/Navigation 292:1103): an
  ink capsule (`b.tabCapsule`, the same in both themes, with a 1.5pt `b.tabRim`
  rim in dark) 12pt in from each edge
  inside the safe areas and at most 640 wide, radius 32, padded 8 across and 6
  down, floating 8pt above the safe area (or 8pt) on a clear strip (UI-017,
  founder 2026-11-01). Content scrolls behind it and stays visible beside and
  below it; only the capsule covers anything, and a tab screen's scroll pads
  past it by its height and 32pt. It has no shadow, hairline or chartreuse
  wash. Five equal 62pt cells, radius 20,
  padding 4, gap 4: a 22pt Iconsax glyph over its word in C2 small (13/18).
  From reading size 1.3, when the widest word cannot fit whole in its cell
  (`tabLabelsShown`), every tab shows its glyph alone and keeps its full
  accessibility label (F947, founder decision 2026-10-31).
  Selected is the `tabSelected` violet pill under the cell with the Linear glyph in
  `tabGlyphSelected` sun and the word in `tabLabel` cream at Outfit Bold;
  unselected is the Linear glyph and the word in cream at Outfit Medium on the
  ink. Only the pill moves (`nav/TabPill.tsx`, UI-018): pressing in on another
  tab springs it there on the snap spring with one selection tick, the sun glyph
  and bold word moving with it, and a press that slides off puts it back (F981);
  a sideways drag from any tab moves it to
  another (F963), a selection tick as the drag starts and at each cell it crosses,
  landing like a tap; under Reduce Motion it jumps. A still long press is never
  claimed, so the Large Content Viewer keeps working. When a tab becomes the selected one its
  icon lifts once in `nav/TabGlyph.tsx` (up 2pt, home on the pop spring; one
  drawing, never scaled, so it stays sharp), which since F981 is on press-in
  of a closed tab and again on the open tab when that press is cancelled; never
  on launch or on a tap of the open tab, and under Reduce Motion it does not move. The Practice
  dot is 6pt sun, so it reads on the ink, and pops in once when practice
  becomes due while the bar is open. Cells keep the 62pt floor and labels wrap
  at large text: from a 1.3 reading size each cell takes a fixed fifth. The
  words are Today, Explore, Speak, Practice and Journey (routes `Home`,
  `Explore`, `Tutor`, `Practice`, `MyFrench`) over `home`, `exploring`,
  `microphone`, `cards` and `progress`; the decisions live in
  `nav/tabBarModel.ts`. Friends is an optional Profile route.
- **Highlight**: the highlighter (SNIPPETS highlight): a still band in
  `highlight` behind one French line, at most once per screen and only on white,
  paper, or the dark card (`b.dark.card`). The dark card joined on 2026-10-22
  (founder decision): Journey's Your French card follows the theme, and the
  same pen with ink words stands apart from the dark card and ground and keeps
  ink above 4.5 (`palette.test.ts`). The band is decorative; the line on it is what is read, marked as
  French (`frenchText`) so a screen reader reads it in a French voice.
- **SoundTag**: a sound, named: its IPA as notation beside one French example
  word, such as /ʁ/ rouge, read as one element.
- **LadderMark**: the four rungs in `rungColor`, the current one drawn taller,
  beside the rung's sentence from `rungLabel`. The rungs are decorative.
- **LevelPath**: each level (A0, A1), its can-dos in order, and one "You are
  here" stop in the highlighter. A done stop is an ink dot, a stop ahead a
  hairline ring, and each stop is one sentence to a screen reader.
- **SceneBrief**: the brief for one scene: an optional level and label as the
  one caps line, the French title as the fitted French hero, the title, "You'll
  be able to" and the can-do, two or three lines to say, minutes, support and
  tutor, the reason, then the caller's one Start and quiet "Type instead". The
  Start and the corner (the 44pt bookmark slot, in flow) arrive as nodes the
  caller built, so the one-primary-action rule stays countable from the
  screen's own file.
- **PhraseCard**: one French line, large, sized by `fitDisplay` rather than
  clipped, with a round white 44pt speaker beside it on a paper hairline and
  the ink speaker mark. It says "Hear" before it sounds and "Stop" while it does.
- **SpeakCircle**: THE microphone: one 108pt circle used by every speaking
  surface. Green-ringed when waiting, green-filled (with the live glow, the
  only shadow in the app) when live — green means "you speak", matching the
  voice circle — hairline-muted when the tutor holds the floor.
- **Icons**: Iconsax-sourced, generated, Linear for controls, Bulk for tiles
  and states. One family: Iconsax free icons (held by the founder under the
  Iconsax free licence) plus a few of Luvani's own drawings, generated by
  `npm run icons` from `scripts/icons/icons.config.mjs` into `src/icons/`, every
  stroke at the one pen of 2 on a 24 box, coloured only by the tokens the
  caller passes, and decorative: the control around an icon names it. A screen
  draws `<Icon name="..." />`; `IconTile` sets a Bulk icon on one of six grounds
  with the one mark colour that may sit on it, and `GoalDial` draws a daily
  goal's size. What moves is `AnimatedIcon`, around a still drawing, and only
  for a real event. The older names in `components.tsx`, `glyphs.tsx` and
  `nav/icons.tsx` are delegates to the set until their callers move, and Speak
  is still the same microphone as the control. No Iconsax file is ever
  committed loose; each generated file carries the licence notice, and
  `docs/design-assets/ICON_SET.md` lists every icon. The Apple and Google marks
  stay drawn by hand, filled in the one colour they are given.
- **Art**: the single raster renderer, using registry sizes or its compact
  variant. Illustrations sit within content panels, never behind headings.
- **TabHeader**: the tab's title block. A `display` title on the left, one plain
  purpose line beneath it in soft ink, and an optional trailing `Monogram` on the
  title row. It mounts as the first child of a tab's scroll body, never in the
  frame's `header` slot, so the fixed title and purpose can scroll at large text.
  It still has a centred variant, but since P2 (19 October 2026) no screen
  uses it: Profile draws its own large title and identity row instead. The
  shared `ScreenHeader` draws no hairline by default, and its way back is
  the round white back button at the touch floor. A long reading screen (the
  Privacy screen) draws a `t.line` hairline under the back row once
  scrolled, at the line where its content is cut, and once its `display` title
  has scrolled away the title rides the back row in `heading`, hidden from screen
  readers. Its body text is full ink, with the intro muted, and 44pt section links
  in `t.link` sit under the intro, off where the screen sits inside a sheet
  (DECISIONS.md UI-022).
- **Monogram**: the learner's initial drawn one way (SNIPPETS header-tab). A
  white initial in Outfit Bold on an ink disc, hidden from assistive tech, at
  `HIT` in the header button. Its initial comes from `firstNameOf`, the
  greeting's own name rule (`profile/avatar.ts`); with no name it draws the
  neutral `user` glyph in white instead of a letter. Profile's own identity disc is the exception since
  P2: 64pt `colour.sun` with the initial in `paper.ink` at `title`, drawn once,
  because the design gives the learner's page a warmer mark than the header.
- **Grouped list** (`settings/SettingsGroup.tsx`, P2): what Profile, Learning
  preferences, Settings and Subscription are built from. A quiet header in
  `small` muted ink inset 16, a `surface` list at `corner.tile` (18), clipped, a
  footer in the same ink, and 28 between groups. Rows (`SettingsRow`,
  `SwitchRow`, `ChoiceRow`) take 16 across and 13 down with a 52 floor; the
  label is `body` in text ink, a long answer is a muted subtitle under it, a
  short one a muted value at the trailing edge, a chevron when the row leads
  somewhere, and a destructive label is `danger`. Separators sit inset 16 from
  the left in `border` at 70%. Outside a group the same rows keep their older
  card shape, so the memory screen, social settings and onboarding are
  unchanged. Switches stay on `accent.brand`; the off track is `paper.field`
  everywhere (3:1 on white), no longer the grouped list's hairline.

More shared parts:

- **RoundButton**: back and close are a white disc at the touch floor with the
  set's back or close icon; next is a 64 disc (sun on blue or coral, ink on
  sun) with its word beside it.
- **ColourCard**: the feature card: one colour ground, or a pastel one
  (`ground="pastel.sage"` and so on), at `corner.card` (20) with no hairline
  or shadow, words in `textOn`, the secondary in `onColour`. `lift` is for an
  illustrated Explore tile only. The whole card
  is a target only when it holds no pill of its own.
- **HeroNumber**: the one giant number with its unit on a colour board, one
  phrase to a screen reader. (`StatTile`, `StatRow` and `type.statSm` left
  with Today's old stats row, UI-015; Today's stats are `LipTile` stat tiles.)
- **Chip**: the one small pill, two variants. `filter` is a choice in a row of
  them: 44pt tall (`minHeight: HIT`, so the floor holds at any reading size),
  white with a hairline, and when chosen filled with ink, with white words and
  a tick, so the state is never colour alone. It says selected on a device
  (`accessibilityState`) and on the web (`aria-selected`, F522), as a tab by
  default or a button. `meta` is a still fact such as "About 6 min" or a
  scene's state: never pressable, on white, ink or lavender, with an optional
  mark before the words. Today's quest XP chips use the `butter` and `sage`
  meta tones, ink words on both pastels. On a blue card a filter chip may take
  `ground="violet2"` (Speak's own topic chip): white words only, never
  `onColour.blue`, and it falls back to the chosen ink fill when selected. The
  archive's filters and My French's situation state both draw it.
- **LockBadge**: a lock, two forms, naming the plan that opens it (F910,
  founder decision 14, 2026-10-29). The pill reads the plan's name, "Core" or
  "Max", in blue `badge` words beside a blue lock, 26 tall, on lavender (or
  white when it sits on a lavender card). The round form is a 28pt white disc
  with the blue lock alone. Both say "Locked. Part of Core." (or Max) to a
  screen reader. The plan is the feature's (`requiredPlan`, from
  `capabilitiesFor`), never the learner's, so a learner in Core's store trial
  still sees a Max lock say Max. It is pure presentation and never decides
  whether something is locked: `access/featureAccess.ts` does, and a surface
  draws the badge only when that seam says locked. The seam reads the D24
  billing standing (`featureLockedNow`) and fails open, so a plan nobody could
  read shows no lock. Inside a control whose label already ends with
  `lockSaid`'s words, the badge is hidden from screen readers so the words are
  heard once. A locked Journey section keeps its heading and badge and shows
  one teaser line that opens the Wall, never its content.
- **OptionRow**: a one-tap choice, now a thin name for `Choice` as a button
  row: white with a title and a line under it and the field ring when not
  chosen, the brand blue with white words and a white disc holding the blue
  check when chosen. A Hear is its own speaker button beside it. The choice is
  said on a device and on the web.
- **Sheet**: a bottom sheet under an ink scrim at 0.45 that closes it, modal to
  VoiceOver, with a grabber and a title. No drag to dismiss. A `t.line` hairline
  is drawn under the title row once the content has scrolled (UI-022).
- **Skeleton / QuietLine**: still sand blocks that say Loading once, and a
  small centred reassurance.
- **FrenchBlock**: a French line, large and marked as French, the English
  under it, and a 44pt hear disc that says Stop while the line sounds.

The icon controls, appended in come alive (D2, F727). Each presses through
`Press`, casts no shadow, says off in colour rather than opacity, and plays no
sound of its own:

- **IconButton**: a button with no visible label carries a spoken label. It
  draws one of six marks every phone reads the same way (back, close, hear,
  keep, replay and remind), and anything else is an `IconAction` with its word
  on screen. The label is required and is what a screen reader says; the mark
  is decorative. The target is the 44pt touch floor, or a 56pt disc for the main
  audio on a page, both from `HIT`. Plain is the mark in its ground's ink, disc
  is the white disc with an ink mark, ink is the ink disc with a white mark. A
  toggle that is on (kept, reminders on) turns its mark Bulk, in brand blue
  where it would be ink, and says so on a device and on the web; it moves only
  through `AnimatedIcon`, on a real event. Off is soft ink on paper or white, a
  sand disc, or the ground's own secondary on a colour. It presses as deep as a
  tile.
- **IconAction / IconActionRow**: an icon with its short word, for every
  other action. A tile is the icon over the word in a white tile, 72pt tall,
  two to four sharing a row and wrapping two to a line at the largest reading
  sizes; inline is the icon beside the word at the touch floor, in the ground's
  words colour. A chosen tile takes the blue ground's pale secondary, a 2pt
  brand border and a Bulk brand icon, pops once and lights the ring layer; on a
  blue or coral ground it takes the sun with ink. Busy turns the icon into the
  turning refresh and says busy. Off is the sand tile with soft ink.
- **Choice**: the one choice, for every option, plan, voice, level, goal and
  time: a 72pt row with the tile at its head, the title, a line under it and a
  28pt disc, or a tile for a grid of two. It is the raised tile (UI-023,
  revisiting D7's "no 3D lip"): the face at `corner.tile` (18) on a 4pt lip
  drawn as a View under it, never a shadow, sinking 2pt while pressed. Not
  chosen, the face is white with its 2pt field ring on the `lipPaper` lip; the
  ring stays `field`, not the line hairline, because an unchosen option's edge
  must reach 3:1 (F921). On a white card the face is the paper instead, so a
  choice never matches its ground. Chosen, it is the brand blue on the
  `lipBlue` lip with white words and a white disc holding the blue check, or
  the sun on the sun lip with ink words on a blue ground; the tile inside turns
  white with a brand mark, and it pops once and lights the ring layer. It is a
  radio by default, and `role="checkbox"` serves a multi-select list; both say
  checked on a device and on the web. A Hear is its own speaker button beside
  it, so hearing never chooses. `OptionRow` and the first run's `Choice` are
  thin names for it, and onboarding's old `BoldChoice` folded into it.
  Answers in a drill are `LipTile`s, not
  `Choice` (UI-016).

The deprecated TintRow, TintPanel, TintDisc, IconRowCard and HeroCard wrappers
are deleted. Callers use LedgerRow, Card and SceneBrief directly. No tint or
retired wrapper is allowed in production source.
## Illustrations

### Flat drawings

Revamp B's pictures are ILLUSTRATIONS.md's flat drawings, one illustrator's
hand: flat fills from the palette only, no gradients, no outlines except
deliberate 3pt ink or white strokes, no words and no faces. They are vectors,
generated rather than drawn in code by hand. `node scripts/illustrations.mjs
<kit>/ILLUSTRATIONS.md` converts each drawing's `<svg>` into a react-native-svg
component at `src/art/flat/<id>.tsx` and writes the one registry,
`src/art/flat/index.ts`: the component, its viewBox, and the sizes the
catalogue displays it at. Every hex goes through one map to a palette token,
and `lilac` exists for these drawings alone. An element, an attribute or a
colour the map does not know stops the script, so a new drawing cannot bring a
colour, a gradient or a word in unannounced. Running it twice changes nothing.
Never edit a generated file: change the catalogue and run the script.

Screens draw through `Illustration` (`src/art/flat/Illustration.tsx`), by name:
`<Illustration name="state-offline" />` at the catalogue's large size, or
`fit="small"` for its second size. A caller never writes a width. On a narrow
phone the box narrows to its column and the drawing is contained in it, centred.
Every drawing is decorative, since the words beside it say what it shows, and
at most one sits on a board (STYLE section 9). `src/art/flat/scenes.ts` maps
each scene to its place drawing, `sceneIllustration(id)`, by mission rather
than by place because the café has two scenes and two drawings. The recap's
`postcardIllustration(id)` in `src/recap/postcardArt.ts` does the same for the
thirty-one postcards, one per scene.

The registry ships 75 original drawings:

| Drawings | Sits on | Large | Small |
|---|---|---|---|
| `place-cafe-counter`, `place-cafe-terrace`, `place-hotel`, `place-market`, `place-directions`, `place-day`, `place-apero`, `place-restaurant`, `place-pharmacy`, `place-station`, `place-parcel`, `place-neighbour`, `place-weekend`, `place-workplace`, `place-phone`, `place-doctor`, `place-shop-return`, `place-flat`, `place-family-dinner`, `place-club`, `place-bank`, `place-plans`, `place-montreal-coat`, `place-office-help`, `place-birthday`, `place-leak`, `place-story`, `place-film-talk`, `place-interview`, `place-remote-work`, `place-grandmother` | A blue or coral card | 350 by 220 | 262 by 165, a hero spot |
| `state-notebook`, `state-offline`, `state-microphone`, `state-headphones`, `state-postcard-frame` | Paper, where their ink lines carry the shapes | 160 by 160 | 120 by 120, under a headline |
| `celebrate-confetti` | Blue or coral, laid over the whole card | 390 by 260 | |
| `celebrate-wrapped` | Blue | 350 by 260 | |
| `postcard-cafe-counter`, `postcard-cafe-terrace`, `postcard-hotel`, `postcard-market`, `postcard-directions`, `postcard-day`, `postcard-apero`, `postcard-restaurant`, `postcard-pharmacy`, `postcard-station`, `postcard-parcel`, `postcard-neighbour`, `postcard-weekend`, `postcard-workplace`, `postcard-phone`, `postcard-doctor`, `postcard-shop-return`, `postcard-flat`, `postcard-family-dinner`, `postcard-club`, `postcard-bank`, `postcard-plans`, `postcard-montreal-coat`, `postcard-office-help`, `postcard-birthday`, `postcard-leak`, `postcard-story`, `postcard-film-talk`, `postcard-interview`, `postcard-remote-work`, `postcard-grandmother` | Mint or paper, in their own white border | 300 by 190 | 165 by 105, in a row |

The six mouth guides (`mouth-y`, `mouth-u`, `mouth-r`, `mouth-nasal-an`,
`mouth-nasal-on`, `mouth-zh`) are recovered from the original local design kit,
converted at 200 by 160. Practice's sound card and the measured sound journey
map the exact IPA symbol to the corresponding guide, with an authored cue in
words. Unknown sounds draw no substitute. The thirty-one place drawings, state drawings,
recaps, earned postcards and the weekly story reach their relevant screens.

### Mascots

The cloud and the toast are Luvani's mascots (UI-014). They are drawn by hand in
`src/art/mascots/` from the cloud in `cloud-cheer` and the orange companion in
`friends-cheer`, with the same shapes. Only the eyes and the mouth change, one
face per state of the live room, and the drawings themselves never move. In the
live room the cloud is the microphone button, so it takes a 2.5pt ink outline to
keep an edge on the cream paper. They look the same in light and dark. Ink,
white, sun, peach and lavender come from the tokens above; these four are theirs
alone.

Cloud also has two posed bodies (`art/mascots/mascotPoses.ts`, UI-019).
**Listen** has a hand cupped to the ear and sound arcs in the theme's link colour
(brand blue in light, periwinkle in dark, so they clear the 3:1 mark floor), and takes
the `listening` face. **Cheer** has both arms up and two stars in sun, and takes
the `cheer` face. **Hold** clasps the yellow phrasebook under both arms and
takes the `idle` face; **rest** sleeps with "z z" and takes the `paused` face
(UI-019 4A, for the quiet moments). Each stands on a soft ground shadow (ink at 20%, which does
not show on a dark ground) and is drawn in its own
box, wider than the body, so a posed Cloud's size is the width of that box. A
Cloud with no pose is the drawing above. The limbs are ink, drawn in the text
colour of the screen they stand on (the sheet's word colour on the right
sheet), so they show in dark mode; drawn marks with a tone follow too ("z z" takes
the ink, the listen arcs the accent), while filled marks keep their palette fills.
Lines that lie on the white body or the yellow book (hold's arms, the book's
outline) keep the dark ink, because those are the same in both modes. The body, cheeks and face are unchanged in
both modes. For the blink, `CloudLids` draws card-white lids over the open eyes
with the asleep face's closed curve, and `Blink` fades them in and out.
`CloudLids` also draws lids for the unposed Cloud, which the resting recap
Cloud uses when there was no reply (UI-020).

| Token | Value | Role |
|---|---|---|
| `mascot.cloudUnderside` | `#C7DAD5` | The cloud's shaded underside |
| `mascot.cheek` | `#EF8770` | The cloud's cheeks |
| `mascot.toastCrust` | `#F59A45` | The toast's crust |
| `mascot.toastFace` | `#F9B694` | The toast's face |

### Today's sky

The band behind Today's greeting follows the hour (UI-015). `sky.light` has
four hours, `sky.dark` a day and a night. White words and glyphs sit on every
ground and chip and clear the 4.5 text floor; the disc and the tile lip are
decoration. Values shared with other tokens are references, not copies.

| Token | Value | Role |
|---|---|---|
| `sky.light.morning.ground` | `#3B2FE0` | The sky ground, morning |
| `sky.light.morning.disc` | `#FFC93C` | The sun or moon disc, morning |
| `sky.light.morning.chip` | `#5A50EA` | The profile chip, morning |
| `sky.light.morning.lip` | `#2A20B0` | The lip under a stat tile, morning |
| `sky.light.afternoon.ground` | `#4B3FF0` | The sky ground, afternoon |
| `sky.light.afternoon.disc` | `#FFE08A` | The sun or moon disc, afternoon |
| `sky.light.afternoon.chip` | `#6A61F0` | The profile chip, afternoon |
| `sky.light.afternoon.lip` | `#2A20B0` | The lip under a stat tile, afternoon |
| `sky.light.evening.ground` | `#2A2390` | The sky ground, evening |
| `sky.light.evening.disc` | `#EF8770` | The sun or moon disc, evening |
| `sky.light.evening.chip` | `#433BB0` | The profile chip, evening |
| `sky.light.evening.lip` | `#16123A` | The lip under a stat tile, evening |
| `sky.light.night.ground` | `#16123A` | The sky ground, night |
| `sky.light.night.disc` | `#EEE8FF` | The sun or moon disc, night |
| `sky.light.night.chip` | `#2E2860` | The profile chip, night |
| `sky.light.night.lip` | `#0D0A1A` | The lip under a stat tile, night |
| `sky.dark.day.ground` | `#363064` | The sky ground, day |
| `sky.dark.day.disc` | `#EEE8FF` | The sun or moon disc, day |
| `sky.dark.day.chip` | `#4A4170` | The profile chip, day |
| `sky.dark.day.lip` | `#0D0A1A` | The lip under a stat tile, day |
| `sky.dark.night.ground` | `#0D0A1A` | The sky ground, night |
| `sky.dark.night.disc` | `#EEE8FF` | The sun or moon disc, night |
| `sky.dark.night.chip` | `#4A4170` | The profile chip, night |
| `sky.dark.night.lip` | `#0D0A1A` | The lip under a stat tile, night |

### Raster scenes, retired

The place watercolours, `apps/mobile/assets/art/`, `Art.tsx`, the raster
registry and its map retired with revamp B (F599). Nothing in the app imports
`Image`, and every picture is a vector. The welcome, cake, wave, empty table,
recap postcard, phrasebook and wall-map rasters went before them.

The daily library and today's phrase show no pictures of places. Their French,
glosses, notes, examples and audio remain.

### Inline SVG

The static pen in `src/illustrations/pen.tsx` uses ink strokes at the one
`STROKE` (2 since revamp B), round caps and joins, a 200x150 viewBox and stipple shading. Frame spreads `decorative` on
every SVG. `NobodyYet` and `StillWriting` retain their empty-state marks but no
longer animate. `RewardMark` remains the static tick beside a drill verdict.

SpeakBubbles, OnboardWave, the unused onboarding drawings and LearnStack are
deleted. All twenty daily-pack drawings, their selector and their unused card
are deleted. The illustration animation hook and moving layers are gone.
`motion.test.ts` and `surfaceContract.test.ts` enforce static illustrations;
Legacy illustrations stay static; C2's scoped layer host and the other bounded
motion hosts are listed in the Motion section.

### Game art

The streak flame, the medal, the level crest and the freeze and repair marks
are flat vectors built in code (come alive, decisions D10 and D22), not
catalogue drawings, so they live in `src/game/art/` and stay out of the flat
registry and its pinned 29. Each is a list of named parts on a 100 by 100 box in
`src/game/art/shapes.ts`, and every part names its fill by palette token
(`colour.coral`, `paper.field`), never by value, and never the highlighter or
lilac. They keep the one hand: flat fills, no outlines, gradients, shadows,
faces or words. A waiting state is the same drawing in the paper greys: the
unlit flame before the day's first practice, the next medal on the badge shelf,
a used freeze. On a colour ground, a drawing that uses the ground's own colour
trades it with white, so the flame on the coral milestone card is white and
sun. Every one is decorative: the words beside it carry the meaning, and the
crest draws no level number or name. The flame lights from an ember and
flickers three times while in view, by moving whole layers with transform and
opacity; the rest are still. There is no chest (D22).
`node --experimental-strip-types scripts/art/game-art-sheet.mjs` writes the
contact sheet, `artifacts/game-art/index.html`: every drawing in every state at
48, 96 and 160 px on paper and the four colours. The founder approves the art by
eye on that sheet before it ships, and `src/game/art/shapes.test.ts` (F746)
holds every part to the palette and its 100 box, and every Svg to `decorative`.

The celebrations draw this art on their stages: the flame on the streak cards,
the crest on a level and the medals on a badge card. Where a confetti burst cannot be its own final frame (under reduced
motion, and on the web once it has fallen) the catalogue's `celebrate-confetti`
is laid over the stage instead, through `src/celebrate/ConfettiStill.tsx`, which
is also what keeps that drawing on a screen. On a mint, sun or paper ground its
pieces of the ground's own colour fall away into it; the rest still read.

## Structure

First run builds the learner's plan through purpose, interests, self-reported
level, confidence, focus and daily goal, then a tutor step with the
recommended tutor already selected (F926, 2026-10-29), so Continue is never
disabled waiting for a pick.
“Meet your tutor” says “Listen, then choose your tutor.”; tutor cards keep names
without an AI Tutor suffix, and hearing a sample never selects it. The linked
Terms/Privacy declaration and processing disclosures precede real guest
practice. A refused microphone offers typing. Name and conversation goals
remain optional Profile choices after setup. Returning learners sign in; the
repair flow retains its existing account-scoped questions and known refusal
gate, with a Terms notice in place of an age question.

Returning Sign in uses “Good to have you back” above a centred form and embedded
official Apple/Google buttons. It omits onboarding progress, password-strength
requirements and guest-practice copy. Create account retains progress and
“Your practice stays with you”, together with its actual password guidance.
Provider configuration and real authentication outcomes remain authoritative;
the presentation does not imitate a successful sign-in. Email Next explicitly
advances to Password; typing alone never changes focus.
The primary action hides while the software keyboard is open, and native
insets scroll the focused field into view. Live Dynamic Type changes refresh
text measurements without capping the system size. Shorter viewports tighten
spacing; tall windows centre the reading column.
Keyboard and accessibility overflow remains scrollable to keep fields reachable.

The signed-in app has five tabs (Today, Explore, Speak, Practice, Journey),
each opening Profile from the labelled avatar. Explore's content is the
catalogue ported from the Codex branch; the other four still show their
revamp B content until Phase B rebuilds them. Friends is a Profile route and retains shared challenges and moderation.

| Tab | What it is |
|---|---|
| Today | Since UI-015 the sky band (`home/SkyBand`) with the greeting and the three stat tiles (`game/TodayStats`, `game/TodayStatTiles`), one hero card (the fix, or the lead) and the remaining stops as rows. Before it: the greeting, then the hero (`game/TodayHero`, retired): the flame and the run, which open the Streak screen, today's goal ring in measured minutes and the level chip, each from the game layer and absent rather than nought when unread; one factual nudge line only while a run is waiting on today. Then one shared next task: unfinished personal practice, usable practice, then a scene on the blue brief with its place drawing (the next scene leans towards the learner's onboarding goal, and its eyebrow says "Picked for ..." when the goal chose it); a truthful plans gate when the free allowance is used; genuine local practice offline; a lifetime day count; starting scenes or two week sentences; today's three quests (`game/QuestsCard`, the one quiet line once all three are done, no chest); today's French with Practise it, Save and More phrases; friends. A number that rose since Home last drew it counts up once and never counts down. Since 2026-10-29 (F934, UI-012) the next task is one stop on Today's path; when the tutor's server cannot be reached it says "We can't reach your tutor right now" ("You're offline" only when the device is), and with no next scene it opens Explore. |
| Explore | Topic tiles with their drawings, conversation ideas shaped by learning preferences, skill and practical collections, and search over scenarios, missions and phrases. A collection or scenario opens `ExploreCollection`; the last rows open the word library and Journey. |
| Speak | The chosen tutor or real continuity, the same next task as Home (the same goal-leaning scene, its eyebrow "Picked for ..." when the goal chose it; the path's "you are here" stays the spine position), then the current level scene path. The grouped scene list opens a brief before starting. |
| Practice | One ready next practice made from the learner's saved work or due review, with its French line first, then an optional sound example and guide. The three rows for replay, own phrase and due review appear only when they can start. Shadowing is free offline. The archive is one level down in Conversations. |
| Journey | A first task when empty. Once there is practice, Your French comes first, under the band, on the theme's card in both modes (the band sits on the dark card in dark mode): phrases used in conversation and how many held up when the situation changed, the ledger's featured phrase (the one Phrasebook and Home feature) in the one `Highlight` the tab draws, then up to five ledger rows as chips, held ones tagged in words, and "and n more in your phrasebook" when the lane holds more than is drawn; lines that were called out and later came back clear (per line, from the sound journey, never a score); and scenes earned on your own with up to three French titles. Each part is absent without saved evidence and opens its own place (Phrasebook, Sound journey, Postcards); with none yet, one forward line with no numeral (it drops the sounds clause while sounds are locked). Phrases sit behind the full journey lock and sounds behind the sounds lock, each then a teaser; scenes are free. Each Your French state, light and dark, at 375pt and at large text, is shot in `artifacts/your-french-2026-10-22/` from the dev preview's fixed learners. Then: the numbered level and its XP (`game/LevelXpCard`, never a rank name), the run and this week holding the weekly day line (`game/StreakSummaryCard`), four counts that open their sources (`game/CountsGrid`) and the badges earned with at most three ahead, never locked (`game/BadgeShelf`). Then independently earned can-dos before the A0/A1 level card, the one pill; earned postcards as a shelf of drawings and a week story, only with evidence; saved phrases, sound evidence, conversations and goals as rows, each led by its tile. |
| Profile (avatar) | B-Profile (2026-10-21): the back disc and the 44pt gear, the 76pt sun disc with the initial, the 30/800 name (the page's heading), "Learning French since" when known, and an Edit pill. A white stats card (stage, level over XP, the run) opening Journey and Streak; the blue plan card ("Your plan" in sun, the plan's name, what Free includes, See plans to the Wall; an unread or unknown plan names no plan and is never called Free). Then Learning (preferences, the tutor as the orb opening the voice sheet, what the tutor remembers with the round lock), Your French (Your journey, Saved phrases with the saved count, Your sounds with "One sound is ready to revisit" only while the sound journey holds one, and the round lock) and More (Friends, Help and feedback only with a contact address, Privacy). The tab bar sits under it with no tab selected. |

Two routes hold the standing choices and the plan (P2, 19 October 2026). Both
are pushed with the shared header's chevron and an inline title, and both are
grouped lists.

| Route | What it is |
|---|---|
| Learning preferences | Opened from Profile. An intro line saying these never change the level earned, then Routine (the daily goal as its five choices, the one editor it has), How your tutor helps (correction style, the same row word for word as the memory screen's, then Tutor speaks more simply and Prefer typing), Your goal: one row whose subtitle is the onboarding reason's title, opening the six goals plus Nothing in particular (which clears it; the daily goal's own "No goal" is a different choice), saved through `withOnboardingGoal` with the footer saying it reorders suggestions and never the level earned, and Conversation starting point: one row whose subtitle is the chosen sentence, opening the four options, saved through `withStatedLevel` with the footer saying the earned level stays. |
| Subscription | Opened from the plan row on Profile and Settings. The plan's name at `title`, and a tutor-time card saying the speaking-time band in words and, for a paid plan, when the minutes are fresh ("Fresh minutes on 27 November.", the server's window). One Next renewal row carries the store's own renewal date and price for the product the store says this account holds ("Core, yearly, £119.99. Renews on 27 November.", "Ends on" when it will not renew, "Free until 3 November, then £119.99 a year." in a store trial; F909, founder decision 9), or, when the store did not answer, where to find it (App Store, Google Play, or either on web). It never guesses a date or a price. No minute count and no filled track (F377, F541). Manage in Apple Subscriptions, Compare plans (See plans for a free learner) and Restore. Restore says what the store found: a granted restore says it is on this account and re-reads the plan, and nothing found says so. When the plan cannot be checked, an `inset` notice and a 56pt Try again, with Manage and Restore still there. |

Settings (B-Settings, 2026-10-21) is seven groups in this order: Account,
Plan, Practice, Phone, Appearance and sound, Data and privacy, Help and about,
then Delete account alone in a card with no heading at the foot, standing apart
from every routine row. Rows are the B row: 16/600 label, the answer stacked
under it at 15, a longer line at 13, the 18pt chevron, in a white list at the card
radius (20). Plan adds Free speaking time (the D24 band in words) on the free plan.
Practice has Speaking target and the correction style (into Learning
preferences) and the two switches over the same stores. Phone holds the daily
reminder, its time, the trial-ending reminder, and a refused notification or
microphone permission, with the footnote that at most one reminder comes a day.
Appearance and sound opens the Display choice (Follow device, Light, Dark).
While notifications are denied for Luvani the switch reads off, its line says
the reminder can't be sent, and an Open Settings row sits under it. Summaries that join several
facts join them with commas: middots are out of learner copy.

Three routes carry what used to be a section of a tab. Each is pushed, each opens
with the shared header's one chevron, and each was moved rather than cut, because
a section with a learner's own data behind it is worth a page.

| Route | What it is |
|---|---|
| Friends | Optional shared challenges, privacy and moderation, opened from Profile or existing friend links. |
| Phrasebook | What My French's phrase shelf opens. The one-line card first, a single phrase from the deck with the English showing and the French withheld until an attempt lands, because the thing worth doing should never sit under a list of things already done. At twelve saved entries, local French/English search helps retrieve a line without changing evidence. Then the kept phrases as white cards grouped by where they came from, each with a speaker. Then the cadence set at the foot: ten authored connectors with the note each was written with, the ones the learner has produced unprompted lifted to the top |
| Conversations | What My French's **Your conversations** row opens, and where Practice's archive went. The filters, the vault said in words, then the feed: one row per finished conversation carrying when it was, how long they spoke and what it left behind, each one opening a drill on its own phrases. The pack library opens over it in place rather than as a second push, which is why this screen answers Android's back itself. Deleting a saved conversation, and deleting all of them, is reachable here and nowhere else |

Every tab opens the same way. A **TabHeader** is the first thing in its scroll
body: a display title on the left, one plain purpose line beneath it in soft ink,
and an optional trailing **Monogram** for the learner's initial. It is not passed
to the frame's `header` slot, because a fixed display title over a purpose line is
taller than the screen at the largest reading size and has to scroll with the
content. **Home's purpose line is the hour's question**, "Ready to speak French
this evening?", which is the one purpose line in the app that changes during the
day; `surfaceContract.test.ts` holds Home to reading it from the greeting rather
than spelling it, because a sentence typed into the tab is a sentence that stops
changing and nothing would say so. Home draws no monogram: the initial is
Profile's, once, and the greeting already says the learner's name.

Two rules ride with the block. **One primary pill per door**, so the eye has one
place to go on each thing it can act on. That used to read "one per tab", and it
has only ever been tightened: the count is pinned per tab at exactly what each
one draws, over the tab AND every card it draws, so a pill that moves into a
component cannot go uncounted. Home's pill is Start conversation on tonight's
card. Practice's is its recommended action: resume, a short practice, or the
first conversation, with exactly one branch shown. Tutor has one explicit
Start action in its recommendation panel, with Speak/Type selection; My French has none, because a list of places is a
list and the next place is the first row of it; Profile has none, because nothing
on it is a thing to start.

Secondary destinations are white list rows or quiet links. Labels use sentence
case and ink; the blue is reserved for brand navigation or its colour ground.

Navigation is React Navigation: a root stack whose first screen is the tab
navigator, with the lesson, the conversation, drills, review, the mission chooser
and the three routes above (`Progress`, `Phrasebook`, `Conversations`) as
siblings *above* it. The chooser is a stack screen rather than a tab
because the same surface is needed from three doors: a first run opens on it, a
Home card pushes it, and the Tutor tab's first two doors lead to it. That is what hides the tab bar on a metered screen, and what makes
leaving a live session an explicit act rather than a tab switch — a room that
survives a tab switch is a room the meter is still counting.

Each tab is a glyph and a word in the ink capsule. The selected tab is the
violet cell with a sun glyph and the others cream on ink, with selected state
announced to assistive technology. Its shared
press supplies interaction feedback; the tab itself has no moving wash.

On web the app is still a **460pt centred column**, and the navigator mounts
inside it, so the tab bar is clamped to the column rather than spanning the
browser.

## Inside a conversation

The scene screen uses the live room described above (UI-014): the portrait
stage, the notebook sheet, the composer and the dock. Current-turn support and Help me out, Simpler,
Give me a moment and In English retain their existing protocol actions behind
the practice-support control. They wrap rather than shrink and retain the
44-point floor. A failed connection and a safety stop keep their dedicated
recovery surfaces.

Three rules the row now keeps that it did not:

- **Hear it is only drawn when there is a line to hear.** `hear` speaks the
  support line, so on a hint turn, an options turn or a bare turn the button
  was pressable and silent. It is hidden instead of being taught to speak the
  tutor's line, which would hand back exactly what the support ladder withheld.
- **Replay lives on the newest tutor line** in the notebook, not on a sixth
  chip. Its 44pt hear button plays that line again and shows its ear state
  (`replayEar`) so the affordance is found rather than guessed. The portrait
  above the notebook says who is speaking; the error view's transcript still
  names the tutor on every line.
- **A learner who prefers typing** opens the conversation with the reply box
  already showing and the microphone closed until the circle is tapped; the
  tutor still speaks. It is a standing choice in Profile, not the quiet door,
  which is still taken per session where the learner is standing.
- **Give me a moment stays enabled while the tutor talks.** Everything else in
  the row asks for a line and would talk over them. This one asks the clock to
  wait, and it is answered on screen in the quiet notice slot and never aloud,
  because a spoken acknowledgement of a pause is a remark on the pause. The
  line reports the tutor rather than the learner.

**One quiet line at a time**, in the slot above the control row. A voice hiccup
goes there and clears itself after eight seconds; a connection being rebuilt
goes there and does not, because a blip outlives eight seconds easily and the
one sentence explaining a dead room must not disappear while the room is still
dead. When both are true the reconnect is what shows. Neither is ever how a
safety message is drawn.

**The quiet door is taken where the learner is standing.** "Unable to speak
right now?" and "Continue by typing" both go quiet in the room that is already
open: the microphone goes down, the tutor stops speaking, and the scene, the
meter and the thread all stay. It used to rebuild the session, which asked the
account for a second grant while the first was still running and answered the
learner with a refusal.

**Coach marks** replace the four-page intro: one short note in `groundDeep` at
`radius.chip`, above the control row, dismissed by tapping it or by using any
control. At most one on screen, at most one *new* one per conversation, each
shown once ever. That last pair of rules is what stops three notes becoming the
manual again, spread out.

**The goals stamp as they are reached** (UI-014). The scene's goals are stamps
under its title, with the current goal's short label beside them. When the
learner reaches one, its stamp turns mint and pops once, the cloud mic cheers
with two hops inside `CELEBRATION_MAX_MS`, and a screen reader hears "Goal
reached:" and the goal's own words. A goal already reached when the stamps
appear is simply drawn done, and nothing stamps after a safety stop. With
movement reduced the stamp and the cloud's face change at once, without the pop
or the hops.

**The completion moment** is a card in the support card's own place, so the
screen keeps its shape. Above the mission's own sentence about what the learner
did, the kicker **Scene complete** and the scene's place drawing on the
scene's blue (its white parts would vanish on the white card; left out on a
short screen or at a large text size, so the doors never leave the screen);
then one pill (**Keep talking**, with a line under it saying plainly that
carrying on uses minutes) and one ghost (**Finish and see your recap**). A mint
glow opens behind the drawing and 24 pieces of confetti leave the card's top
edge. No score, no
percentage, nothing about how well, and nothing is heard or felt: the room holds
the learner's ears, so the fanfare waits for the recap. Both doors work from the
first frame. It shows exactly once, at the turn the mission completes, and with
movement reduced it is simply there, with no glow and no confetti.

**End scenes** close every finished sitting in place, on the page that ran it:
a drill set, a practice set, a review, today's phrase and a lesson. One part,
`celebrate/EndScene.tsx`, draws them all, and it follows dark mode. Its band
(`SceneBand`) and tile row (`SceneTiles`) are exported parts, and the
conversation recap draws them too (UI-020). A practice
end is a soft lavender band with Cloud and Toast, the title and its line, up
to three stat tiles (the `LipTile` chrome of Today's stat tile, counting up
with `CountUp`), the goal ring, any quest the sitting finished, and the
phrases with Hear it, each marked settled or "Still settling". A still
settling phrase can be tried again with its answer seen (LEARN-018); that
retry records nothing and its end shows Done only. Summary and Daily use
tiles mode: the tiles, goal and quests with no band, under the page's own
heading. Every number is the GameDelta that `game/settle.ts` read back from
disk once the sitting's writes landed. A tile appears only when its number
exists, and a finish the settle could not read back stands in words with no
number at all. Confetti falls only on a safe save; an unsaved sitting or a
retry's end is calm, with Cloud at rest and no sound. A celebrated end sounds
`complete` with one `celebrate()`, once per sitting. While a sitting page is open, and from before
it settles until its end scene goes, the celebration queue is held, so a streak,
a level or a badge plays only after the learner leaves. A review with
nothing due still says "Nothing waiting." and plays nothing, and a safety stop
has no end scene.

**The answer sheet** (`drill/AnswerSheet.tsx`, UI-016) is one bottom sheet
that rises from the foot of a drill after each answer (the card radius at the top,
a `bType.sheet21` headline). It has four tones, all from the theme. Right is
`mintWash` with `mintWords`, Cloud in its cheer pose beside the headline (80
wide, it pops in and hops once), the French, its English and Hear it,
`correct` and a light arrival haptic; it moves on by itself after 1.4 seconds. Nearly is `butter` with "Nearly." and the real
spelling, `nearly` and a soft haptic, and the field above lights the missed
letters (`drill/litLetters.ts`). A miss is the `card` under a `line` top edge
with no mark, no sound and no haptic: the French with a 44pt Hear it disc, one
Notice on the stage's own colour with the reason, and the after-line. Calm is
the same card for a reveal. Cloud shows on the right sheet only. A miss shows
"Here's how it goes." and waits for Continue; the first ends "This one comes
round again.", the second "It'll come back in your review." (LEARN-017). The
sheet grows to a cap (`drill/sheetLayout.ts`); past it the body scrolls and
Continue stays pinned, so it is always on screen at 320 and at large text.
With a screen reader on, no sheet moves on by itself and focus moves to
Continue, whose name carries the whole sheet. The
living bar sits in the header row between the close disc and the words (8pt,
brand on the card track), fills as phrases settle, carries no digit, glows sun
after three real passes in a row, and never moves back.

**Lines arrive.** A line said while the thread is on screen rises into place
(`BubbleIn`): the learner's a little further, from the orb's side, the tutor's
only fading in. Lines already there when the thread opens are in place.

**The recap is where the conversation is celebrated.** It is the conversation's
end card, one scroll in the end scene's frame (UI-020). Once the room has given
the learner's ears back (the microphone closed, the tutor quiet), the moment the
room held back plays: the `complete` sound and one `celebrate()`, and the band's
confetti only when the scene was finished on the learner's own. The tiles count
up on the strip beat, from the settled practice. When the can-do is earned, the
postcard is stamped in the band after the strip: every finish on the learner's
own this session gets its stamp, the first one louder than the rest, and a
finish with help shows the postcard still. There is no glow, and the stamp
throws no confetti of its own. The only sounds are the chime and the stamp's
own. Each plays once per recap, and with movement reduced every part is at rest.

## Copy

**Chrome is plain English.** Sentence case on buttons; the caps look lives only
in the micro-`label`. French appears exactly where it is content: tutor lines,
lesson text, phrases and their glosses, review fronts, register vocabulary —
and on Home, where the greeting is the hour's French word and the
learner's name, and where the word of the day and the daily situation's starting
line are French because they are the content. The greeting is the one place the
chrome speaks French.

**One greeting, and the hour decides the word.** "Bonjour" from 05:00 until
18:00, "Bonsoir" from 18:00 through the night until 05:00 (the greeting's own
evening window), then a comma and the learner's first name when it is known, with no
full stop: "Bonsoir, Praveen", or the word alone when there is no name.
Teaching somebody to say Bonsoir at breakfast is teaching them wrong, so the
hour picks the word rather than a shuffle.
**The greeting stands still.** The rotation is retired (`greeting.test.ts` pins it):
nothing on Today moves but the orb and the highlighter, and a screen reader hears the
greeting once. The conversation OPENS in English (the spoken question, no menu)
with the French riding along on screen as exposure. The old FRENCH · ENGLISH
paired furniture is retired.

Prose rules: no em dashes where a learner reads, short plain sentences.
Enforced twice — `packages/core/src/copy.test.ts` for core content, and
`apps/mobile/src/copy.test.ts` which walks every non-test app source file and
fails on an em dash outside comments.

Two hard rules, held from the enamel era:

- **No mid-session message contains a number.** End cards may count; a session
  may not score.
- **No mid-session message scolds.** No "wrong", "bad", "failed", "incorrect".
  A rescue reads *"Let's take that one together."*

## Motion

The voice orb, shared press, motion primitives, celebration host and bounded
state feedback animate. Motion answers something that really happened: a
press, a choice, a save, a finished practice. It never stands in for content,
never invents progress, and never holds the learner's next tap for long.
The Hum launch screen keeps its ring turn (2.4 seconds), name entrance and exit
fade (380 ms). It waits for the app's loading holds, draws a still final frame
with Reduce Motion, and hides the underlying app from screen readers until it leaves.

The motion engine, live reduced-motion bridge, press depth, selection feedback,
voice orb, first-run flow and game celebration host are integrated. Persisted
practice outcomes publish through the settlement pipeline; purchase feedback
follows the confirmed store result. The host waits while a live room or recap
holds its queue. No daily chest or extra completion reward is drawn.

### Principles

- Motion answers a real, persisted event. Nothing celebrates a guess, a fake
  count or a safety stop.
- Content is never withheld. Reduced motion shows the final frame, never
  nothing.
- Input is never blocked for more than `INPUT_READY_MS`, 600 ms, and a
  celebration's last beat ends by `CELEBRATION_MAX_MS`, 2600 ms.
- Reduced motion is watched, not sampled. `useReduceMotion` in `motion.ts`
  subscribes to the OS setting. Reanimated reads the setting once, when it
  loads, so `motion/ReduceMotionBridge.tsx`, mounted once in `App.tsx`, hands it
  the live answer, and every call through `motion/drive.ts` passes the same
  answer explicitly. In development Reanimated logs one warning when the bridge
  mounts; that warning is the bridge working.
- Transform, opacity and dash offsets only. Layout props never animate.

### Engine and tokens

Reanimated 4.5.1 with Worklets 0.10.1 is the one engine. It is imported as
`Reanimated`; `Animated` always means React Native's legacy module, which the
files still on it keep until they move. That list only shrinks. The numbers are
`motion/tokens.ts`, and nothing else writes a spring:

| Group | Tokens |
|---|---|
| `DUR` (ms) | instant 0, micro 120, fast 180, base 260, settle 380, slow 420, flight 480, reveal 650, count 900, celebrate 900, burst 1400 |
| `STAGGER` (ms) | tight 40 (words), base 60 (rows), loose 90 (icon rows), tiles 140 (stat tiles) |
| `EASE` | out (0.22, 1, 0.36, 1), settle (0.33, 1, 0.68, 1), inOut (0.65, 0, 0.35, 1), in (0.55, 0, 1, 0.45), linear |
| Press | `PRESS_SCALE` 0.97 for controls, `PRESS_SCALE_TILE` 0.95 for tiles, `SELECT_POP` 1.03 |
| Budgets | `INPUT_READY_MS` 600, `CELEBRATION_MAX_MS` 2600, `BURST_MAX` phone 36, iPad 56, web 24 |

Each spring is described the way iOS describes one, a response and a damping
ratio, and converted rather than eyeballed: stiffness = (2π / response)²,
damping = 2 × ratio × √stiffness, mass 1. `tokens.test.ts` holds every spring
to its description.

| Spring | Response | Ratio | Stiffness | Damping | Use |
|---|---|---|---|---|---|
| press | 0.30 s | 0.70 | 439 | 29.3 | the press |
| pop | 0.35 s | 0.55 | 322 | 19.7 | the select pop, chips, medals, numbers |
| settle | 0.50 s | 0.85 | 158 | 21.4 | bars and cards |
| snap | 0.20 s | 0.80 | 987 | 50.3 | detents, the tab pill (F981) |

### The press

Every tappable part presses through `Press` in `components.tsx`: the drawn
surface scales to `PRESS_SCALE`, 0.97, on `pressTo` and the press spring, and
springs back on lift. Option tiles and icon buttons pass `depth="tile"` and
press deeper, to 0.95. A ratio of 0.7 overshoots a little on release by design.
Do not round the numbers further; a clamped press is a change to STYLE first.

A choice passes `selected`. When it becomes the chosen one the surface rises to
1.03 and settles home on the pop spring, and a blue ring layer fades in four
points around it, resting at 0.16 opacity. The ring is a view under the
surface, not a shadow. The caller swaps fill and words at once and
`accessibilityState` says what was chosen, so the ring is decorative. There is
no second haptic on select. Under reduced motion the scale lands at once, the
ring shows at rest and nothing pops.

A press is cancelled by Pressable itself: when a scroll takes the responder it
fires `onPressOut` and never `onPress`, so the spring returns and nothing
happens.

The highlighter does not draw in. It is SNIPPETS' band, whole from the first
frame. `drawIn` and `DRAW_MS` stay exported with no caller until Stage 6
retires them.

### Primitives

The primitives live in `motion/`, and screens compose them; a screen never
imports the engine. Each takes its answer from `useReduceMotion()`, is
`pointerEvents="none"` and decorative when it is decoration, and stops on its
final frame when it unmounts or the app leaves the foreground
(`motion/landing.ts`). A one-shot waits at most `ANSWER_WAIT_MS`, 300 ms, for
the OS to say whether movement is reduced, then plays the reduced version. Each
primitive's own numbers are named groups in `motion/tokens.ts`.

- `StaggerIn`: children arrive in turn, once, on first mount, the whole cascade
  starting within 480 ms.
- `CountUp`: a real number counts to its value at most 30 redraws a second; a
  screen reader hears only the final value, and the widest value holds the
  width. Ticks follow `motion/countTicks.ts`: by touch at most 12, 70 ms apart;
  by sound at most 10, 90 ms apart; never on the final value.
- `ProgressRing`: a ring draws by its dash offset to a stored fraction. On the
  web it redraws from state at most 30 times a second, because an animated Svg
  prop there is unproven.
- `LivingBar`: a fill springs to its real position from the left, with a shine,
  a spark at its edge, and one stretch when it fills.
- `Burst`: seeded flat confetti (`motion/particles.ts`) in the four colours and
  the card's white, never the highlighter or lilac, and never the ground's own
  colour, at most `BURST_MAX` pieces. Nothing under reduced motion.
- `DiscBloom`: three flat discs open behind a win. It is the spec's Bloom under
  another name, because `Bloom` is a retired export.
- `TokenFlight`: a chosen token travels to where it is kept, at most two at
  once, drawn by the one `FlightLayer` at the root. It lands at once, with
  nothing drawn, whenever it cannot fly.
- `Glint`: one pass of light across a pill that has just become available.
- `Enter`, `Reflow`, `Exit`: entrances, reflows and exits in a layout.
- `BubbleIn`: a transcript line added after the transcript opened arrives.
- `Drift`: something drifts in once from 14pt to its left as it fades in, on
  `DUR.slow`: Today's clouds. Under reduced motion it is simply there.
- `PopOnce`: a mark swells to 1.18 and back on `SPRING.pop` once, when `play`
  turns true: Today's flame when the streak ticks. No scale under reduced motion.
- In a drill (UI-016): the right tile pops once (`PopOnce`) with one `Sparkle`
  (`art/Sparkle.tsx`), a chosen chip flies to its slot (`TokenFlight`), Cloud
  squishes to the voice while listening (`LevelSquish`) and blinks about every
  4 seconds (`Blink`), the answer sheet rises (`Enter`), Cloud pops in and hops
  once on a right sheet (`PopIn`, `Hop`) and the end tiles count up
  (`CountUp`). Under reduced motion none of it moves: the tile, chip and sheet
  are simply there and Cloud is still, with no blink.
- `LevelRing`: two rings swell with a live sound level; under reduced motion,
  three opacity steps and no scale.

### Celebrations

One host, `celebrate/CelebrationHost.tsx`, is mounted once in `App.tsx`, over
everything the navigator draws and outside it, so it covers the first run too.
It plays every full-screen moment, and only for a fact already on disk: the game
pipeline and the wall publish to it (`celebrate/events.ts`) after their writes
land, and every number it shows comes from the moment's own data. The queue
(`celebrate/queue.ts`) decides; the frame and templates draw.

- **A finished practice ends in place.** The screen draws `celebrate/EndScene.tsx`
  on the page: the lavender band with Cloud, up to three tiles counting up (XP,
  time and the screen's own count, each only when its number exists), the goal
  ring drawing from before to now, the quests this sitting finished, the day so
  far ("2 of 3 quests done today"), and the cap line when the daily XP limit held
  some back, then the phrases settled and still settling. Confetti falls only
  on a safe save. It sounds `complete` with one `celebrate()` once per sitting, and
  holds the queue while it is on screen. On the sitting that finishes the day's
  third quest, the day so far is the one quiet line "All three quests done
  today." and it lands with the `quest` sound, which is also the card's one
  sound under Reduce Motion. It sounds once a day: a day another phone already
  finished reads the line silently. Nothing more: no chest, no extra XP, no
  takeover (D22).
- **Then at most three takeovers**, in one order: a confirmed purchase, the
  streak (a milestone replaces that day's plain streak moment), the level (a
  number from `xpLevelFor`, never a rank name), the badges (up to three to a
  card). What the budget leaves over is
  a quiet row under "Also today" on the last card, never a fourth takeover. A
  moment that arrives while that last card is up joins it as a row; one that
  arrives in the moment after it has gone is left for the game layer's
  catch-up rather than played as a fourth.
- **Holds pause, they never drop.** Nothing starts while a microphone or a live
  room holds the audio focus, a sheet or an end card is up, or the app is away; a
  card already showing lands on its final frame and waits. A moment that waits
  longer than ten minutes is let go. A sign-out clears the queue.
- **Nothing after a safety stop.** `tutor/SafetyStopView.tsx` suppresses the host
  on mount: the queue and the card on screen are cleared, sound effects fall
  silent, and nothing new is taken until the screen has gone (F137).
- **Once only.** An account's moment is checked against the synced `game.seen`
  list and marked there when its card reaches its final frame or is skipped, so
  it plays once across every device; a guest's moment and a toast are remembered
  in memory. A moment waiting to play is also kept on the phone (`gameLocal`);
  replaying it once after a crash is the game pipeline's catch-up, which reads
  that copy back, not the host's.
- **The frame** (`celebrate/Takeover.tsx`) is modal to a screen reader and
  moves focus to its title, whose label is the title with the main value, so
  landing there says the whole moment. It announces the moment only where focus
  cannot land, so the two never talk over each other, and a level's number does
  not change under a screen reader. Words sit in the shared frame's scroll in a
  column at most 520 wide, centred on an iPad, and no line is capped. Continue
  is always there, ready by `INPUT_READY_MS` and at once under reduced motion or
  with a screen reader on; nothing dismisses itself. The first tap anywhere
  skips to the end. Android's back is Continue once Continue is ready; before
  that it skips to the end, so a back press meant for the screen underneath
  never loses a moment unseen. Each card's beats are data in
  `celebrate/timelines.ts`, ending by `CELEBRATION_MAX_MS`.
- **Reduced motion** shows each card's final frame at once, watched live, and
  still plays its one sound and haptic, because they are not motion. A card
  that a hold or a skip landed before it began stays silent. Where a
  burst cannot be its own final frame (reduced motion, and the web once it has
  fallen) the still `celebrate-confetti` drawing stands in, through
  `celebrate/ConfettiStill.tsx`.
- **Silent and still in a live room.** No beat sounds or is felt while a
  microphone or a live room is open. A saved phrase shows a small ink toast,
  Toast's face beside "Saved to your phrasebook." (UI-019 4A), that blocks
  nothing and is hidden from a screen reader, because the screen that saved it
  already says so.

### Loops

The live orb and a held icon state such as a playing
speaker have their scoped loops. C2 adds the shared illustration loops and
welcome logo ring defined above, including continuous gentle Home flame
movement. Each loop listens for focus, app state, reduced motion and its own
active/playing/paused state; none owns navigation, storage or repeated reward
events. Cloud's blink on a speak drill (`motion/MascotMotion.tsx`, UI-019) is
one more: its lids fade in and out about every 4 seconds, only while the mic
is live. The resting Cloud on the recap with no reply blinks the same way
(UI-020). It stops, with the lids open, when the mic stops, when the learner
leaves, while the app is in the background (and starts again on return) and
under reduced motion.

### What never moves

The tab bar's cells and capsule (only the selection pill in `nav/TabPill.tsx` slides
and follows a drag, and the selected icon lifts in `nav/TabGlyph.tsx`), the greeting, the highlighter, the skeleton, the layout primitives, the flat
drawings themselves (a wrapper may move one; the drawing
does not), and legal or consent text. Inside a live room only the portrait's
level rings and breath, the goal stamps, the arriving lines, the notebook's
growth, the cloud mic (its listening squish and goal cheer) and the toast's
peek over Help move (UI-014), and nothing is heard or felt; the fanfare waits
for the recap.
On Today (UI-015) the sky's two clouds drift in once on arrival and the flame
on the streak tile pops once when today's streak ticks, beside the numbers that
count up and the goal ring that fills; the greeting and the sun or moon stay
still, and under reduced motion nothing on Today moves.
In a drill only the right tile's pop and sparkle, the chip flight, Cloud
listening (its squish and, while the mic is live, its blink), the sheet rising
and its Cloud's pop and one hop, the living bar and the end scene move. The
question and its stage band stay still, and under reduced motion nothing in a
drill moves. On the recap (UI-020) the posed Cloud is still, the resting Cloud
blinks, and the band's confetti, the counting tiles and the postcard stamp
move, once; under reduced motion nothing does.

### Haptics

Through `motion/haptics.native.ts`, with safe no-ops on the web, and on a device
only while the haptic setting is on, no recorder holds the microphone and no
spoken live room holds the audio session (`hapticsEnabled()` in
`motion/hapticPreference.ts`, over the holds in `sound/audioFocus.ts`; a typed
live room opens no audio session, so it takes no hold). Every native call
swallows its own refusal, so a haptic never blocks navigation or learning state.

| Moment | Haptic |
|---|---|
| Any press (the default) | `pressed()`, a light impact |
| A choice, a toggle, a tab | `tapSettled()`, a selection tick |
| A hint arriving | `soft()`, the softest impact |
| Something earned arriving | `arrived()`, one success |
| A step in a count | `tick()`, a selection tick at least 60 ms after the last |
| A weight landing, a flame lighting | `thump()`, a medium impact |
| A real win: a finished practice, a level, a confirmed purchase | `celebrate()`: success, then medium at 140 ms, then light at 280 ms |
| An error, a refusal, a safety stop, anything while a spoken live room holds the audio session | nothing |

Each beat of `celebrate()` asks the setting again as it fires, so a microphone
opening mid-pattern silences the rest, and `cancelHaptics()` drops whatever has
not fired. `Press` takes `haptic`: `light` by default, `selection` for a choice,
and `none` where the caller answers for itself, as the tab bar does. In
Mélange the parts answer the same way through `Tap` (Mélange, Parts).

### Sound

Twelve short sounds, synthesised for Luvani: tap, select, correct, nearly,
complete, streak, levelup, quest, badge, save, count-tick and whoosh. None plays
until the founder has approved it by ear. Sound effects follow the silent
switch, have their own Settings switch, mix with the learner's music, and never
play while a microphone is open, the tutor is speaking or a live room is open.

### Enforcement

`motion.test.ts` holds the rules:

0. `Animated` means React Native's legacy module; Reanimated is imported as
   `Reanimated`.
1. The engine is imported only in `motion/`, `celebrate/`, `game/art/`,
   `onboarding/firstRun/`, `icons/AnimatedIcon.tsx`, `nav/TabGlyph.tsx`,
   `drill/AnswerSheet.tsx`, the orb layers in `tutor/`, `live/RoomLevels`,
   `speech/useRecorderLevel.ts`, `auth/PasswordMeter.tsx`, the guarded
   `auth/WelcomeSignInGlow.tsx`, the scoped C2 host
   `onboarding/motion/C2Scene.tsx`, and in `components.tsx` only by `Press`.
2. The legacy `Animated` file list only shrinks.
3. Every file that moves reads reduced motion from `motion.ts`, and nothing asks
   Reanimated for the system setting: no `useReducedMotion`, no
   `ReduceMotion.System`, and `ReducedMotionConfig` only in the bridge.
4. A loop runs only where it can be paused.
5. The engine's animation calls (`withTiming`, `withSpring` and the rest) live
   only in `motion/drive.ts`, and every spring is a named token.
6. Only dash offsets and opacity animate through props, and no layout prop
   animates. A busy pill shows it is busy through `PillButton`'s waiting mark.
7. No test imports a module that imports the engine, `expo-audio` or
   `expo-haptics`, because a suite that cannot load disappears.

`tokens.test.ts` holds the springs to their derivations, `components.test.ts`
holds the pill, the link, the ledger row and the segmented control to `Press`,
and `motion/haptics.test.ts` holds the haptic vocabulary. `motion/primitives.test.ts`
holds the primitives' shared promises, and `countTicks.test.ts`,
`particles.test.ts` and `flights.test.ts` hold the ticks, the confetti and the
tokens in the air.

No interface surface casts a shadow except the one soft lift (see Shadow).
## Evidence and remaining work

Core owns earned independence. Bounded completion history preserves its strongest
valid rung and recent replays, on the device and after sync. New day counts retain
date keys when detailed activity ages out. A quiet week supplies no story. A failed
read supplies no new achievement claim.

All six mouth guides are recovered from the original local design kit.
New live task judgments, spoken own-words and hands-free background sessions still
require their backend contracts, real-domain evaluation and the required independent
review. Live pronunciation remains disabled under the founder's existing decision.
The worktree continuation report records those gaps and verification limits.

## Brand mark and launch

The mark is **Hum**: the tutor's orb, humming. A coral core sits inside a sun
ring that ripples in seven lobes, one pointing straight up, on the brand blue.
It is the conversation's orb made into a sign, so the icon promises the thing
the app does. On a light ground the ring turns coral and the core blue; the
one-colour versions are ink and white. It carries no chartreuse. The wordmark is
a rounded lowercase "luvani" drawn as paths, so it needs no font file.

One generator, `brand/source/hum_kit.py`, writes every master.
`apps/mobile/assets/brand/` holds the app's slots: the store icon, the iOS dark
and tinted faces, the Android adaptive layers, the favicon and the splash mark.
`brand/` holds the full kit for the web and marketing, and `src/brand/hum.ts`
holds the geometry the launch screen draws. Their README files say which file
goes where.

The launch. The native splash is the mark at 128pt on the brand blue, and it
is held up until `launch/LaunchScreen.tsx` has drawn that exact frame over the
app and been laid out. Only then is it released, so on iPhone the hand-off
cannot be seen. (Android fades its native splash out over 400 ms, so there it
would show; Android is not built yet.) The ring turns, then the mark lifts and
the name settles in beneath it,
which leaves the stacked logo. Once nothing is loading and the name has
arrived, it fades onto wherever the app was already going: the welcome and
onboarding for somebody new, Home for everybody else. The screens decide that,
not the launch. Readiness comes from the waits themselves, each holding the
launch while it is on screen (`launch/launchHold.ts` lists them): App.tsx's
`Loading`, ProfileGate's profile read, and the guest-practice reads in
GuestAccountHandoff and PreAccountOnboarding. A fast launch waits at most
620 ms for the name; a slow one waits only for itself, with the ring turning
instead of a spinner. The launch is capped at 12 s, above the fresh-device
wait, so a stuck load is never hidden behind the mark. Reduce motion draws the
stacked logo at once and keeps the ring still and upright. A screen reader
meets the launch alone, as "Luvani", and reaches the app once it has gone.

## When something breaks

The app has one error boundary, `src/app/errorBoundary.ts`, and it is the
door's own root in App.tsx, so every screen is inside it. A throw while a screen
draws, or in one of its effects or cleanups, no longer empties the screen. The
learner meets the error screen instead, drawn the way the door's other notices
are: a title, one plain line that says the fault was the app's, and one ink
pill, Try again, at the foot. The line is said through TroubleLine, so VoiceOver
hears it. It names no screen and promises nothing about saved work, because it
can follow an account deletion the learner asked for. There is no back arrow,
because there is nothing behind it to go back to. Try again opens everything
behind the door afresh, the way a relaunch does, while the door itself keeps
what this launch must remember. The launch is drawn outside the boundary and
fades onto the error screen like any other. The words are in
`src/app/appErrorCopy.ts`.

## What has no design yet

Alternate app icons (phase 2 of the come-alive programme) and a Liquid Glass
`.icon` assembled in Icon Composer. Today's icon ships as PNG light, dark and
tinted faces, which iOS 26 renders with its own glass treatment.

### Video review implementation, 4 October 2026

The founder approved expanding the motion contract. `motion/Feedback.tsx` is the
shared animation host for the post-onboarding app. It applies opacity and at most 4pt translation to a
real selection, setup-context change, durable save, completed local practice,
requested help or reopened kept material. Timings are 200/260/440/320/200/260ms
in `motion/feedbackPolicy.ts`; the existing earned-only confetti falls once over
650ms. These are prototype timings, not research measurements. Content and
controls remain available throughout. Reduce Motion shows the final state;
unknown settings wait conservatively. Backgrounding and unmount stop motion.
Event identifiers deduplicate responses in bounded session memory and are never persisted or transmitted.
At that review the press spring and the controlled VoiceOrb were the only
spring and continuous movement; the Motion section now governs both. No fake
progress, punitive mascot or artificial processing delay is added.

At that review there were four primary tabs: Home, Speak, Practice, Progress
(five arrive in A3, see Composition rules). Friends is an optional stack
screen reached from Profile, preserving its URL, invitations and privacy controls.
Home and Speak use `NextTaskCard`: unfinished personal practice, usable personal
practice, then the next authored scene; unavailable live service offers the same
bundled coffee line in the selected tutor's voice. Empty Practice uses that same
card. Colour belongs to meaning: blue next task, sun local café practice, coral
recap with a white French reading surface, mint independently earned can-do.
The first recap view leads with actual French, never a count or illustration.

## Earlier onboarding interaction update, October 2026

This pre-C2 composition used existing vibrant vector brand illustrations with no mascot. It omitted decorative eyebrow labels, pills, repeated account pitches and a tall syllabus. Questions led with one readable heading, illustrated full-width options and a deliberate Continue; the shared primary control used radius.control. The current onboarding composition is under Onboarding and first arrival.

Come alive (README Part 5.C, first run). The promise, where, level and daily goal build a visible "Your French plan" card on the sun: one slot per answer, empty until the learner answers, each answer flying into its slot from where it was chosen (TokenFlight, launched by the card). Answers are icon tiles (Iconsax Bulk on a coloured ground), nothing is preselected, and "Suggested" marks only the daily goal the learner's own answers point at. A disabled Continue or pill is the sand skeleton with soft ink words (a white pill on blue or coral takes blue's pale secondary); turning on fades the ink in and glints once. The plan reveal draws the real daily minutes as a ring with a count-up (Choose each time sets no target, so its ring is the empty track with "No fixed goal") and three real tiles, with one select sound and one settled tap, because setup is not learning. The start sheet keeps the legal order and plays nothing. The first win sets the learner's line beside the natural line; only an accepted reply the learner gave turns the page coral with a held bloom, the drawing rising and one burst of confetti, the correct sound and the celebrate haptic, and anything else stays calm on paper with the nearly sound and one soft haptic. Nothing sounds or buzzes while the microphone is open. Under Reduce Motion every part lands on its final frame and the microphone meter becomes words.

After the win (README Part 5.C rows 9 to 12), day one uses darker green (`#1CB982`), navy type and a cream streak summary. An original local Rive flame ignites for 800 ms, then gently deforms its contour and inner layers while visible; web animates the same cubic geometry. A fresh, durably saved qualifying day owns one central flame-and-message entrance: hold, fade, reposition while invisible, then reveal the settled hero and supporting content in a restrained stagger. First days and milestones take 2,120 ms, ordinary daily updates 1,200 ms. One brief confetti burst, the existing streak sound and a preference-aware success haptic accompany ignition. The actual count never counts up from a fabricated value: one day says “Your streak has started.” and longer runs “Your streak continues.” Seven localised weekday indicators start at the achievement's local calendar date, with a golden check for its completed practice, a clear Today label and neutral future dates; a nearby milestone derives its remaining days from the run. No qualifying run or future-only record gets a streak claim. Continue learning opens Save progress; the no-run state offers Start learning French and opens practice. Optional Remind me tomorrow opens the shared time-confirmation sheet only where available and not already enabled; permission is requested only after the learner chooses Remind me. Back stays accessible, a tap skips without activating the revealed action, and event receipts prevent replay on reopening or retry. Reduced motion and native screen readers show the final still composition; backgrounding, navigation and sheets settle the entrance and pause idle motion. Opening the page never awards a day. The save card shows only earned results, with no “On this phone only” label; the guest home retains its actual run, kept natural line and action tiles. The existing-account first-run offer remains the existing wall, once after a kept practice and gated by real account and store status.

Onboarding motion is interruptible and event-driven: card 180 ms; Continue arrow 100/140 ms; page opacity/translation 270 ms; progress transform 220 ms; illustration pulse 140/220 ms or 300 ms success settle; sheet 310/250 ms. The streak entrance is brief and skippable; its quiet contour-deforming idle runs only while the screen is visible and the app is in the foreground, with Reduce Motion showing a still frame. Native uses supported opacity/transform drivers; web uses its supported driver. Live Reduce Motion changes cancel to final states. One accepted-action haptic, no duplicate selection tick and no vibration during recording; honor the Settings preference. Preserve screen-reader heading focus, modal trapping/restoration, keyboard/safe-area behavior and the visible Close/Cancel action.

## Tutor portraits, start icons and reference lines (Stream E, 2026-10-29)

- Tutor portraits (founder decision 25, F945): every tutor surface draws
  `<TutorPortrait voice size ring>`, the learner's own tutor from
  `onboarding/tutorPortraits.ts`, clipped round with a 2pt ring that clears 3:1
  against the surface under it (`t.text` on a card, `t.sun` on the chosen blue
  card, `t.onBrand` on violet2 or hint). The canvas tutor-orb stays only where
  no tutor is chosen yet (the choose step's band) and in the dev preview. To
  revert, swap `TutorPortrait` back to `<BArt name="tutor-orb">` at each call site.
- Start icons (F941): a start shows a keyboard for typing and a mic for
  speaking; the quiet other-mode link shows the icon of the mode it offers.
- "One line to try" (Missions and First scene, F943): the English sits under
  each French line in `small`, muted ink, from the mission's `referencePhrasesEn`.
- Voice previews (F944) are labelled as plain sentences: "Listen to Émilie's
  voice", "Pause Émilie's voice", "Try Émilie's voice again".
