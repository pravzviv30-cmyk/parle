# Decision log

Record new lasting architecture and development-workflow choices here. This log
starts on 10 October 2026; it does not reconstruct the project's earlier history.
Existing product and technical decisions remain in [PRODUCT.md](PRODUCT.md),
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and the domain documents.

Use a stable ID, date, status (`accepted`, `proposed` or `superseded`), decision,
reason, consequence and source. A proposal is not permission to implement it.
When a decision changes, add a superseding entry and link it from the old one.
Routine task progress belongs in its change plan.

## DEV-001 — Add a small shared agent entry point

- Date: 2026-10-10
- Status: accepted
- Decision: use root `AGENTS.md` for repository navigation and working rules,
  and `CONTEXT.md` as an index into the existing documents.
- Reason: Luvani already has detailed context, but its root instructions were
  centred on Claude Code. A root entry point makes the same structure discoverable
  to Codex without loading every document.
- Consequence: retain the current workspaces and domain sources of truth; keep
  Claude-specific commands and model pins in `CLAUDE.md` and `.claude/`.
- Sources: [change plan](docs/changes/agent-workflow.md),
  [official AGENTS.md guidance](https://learn.chatgpt.com/docs/agent-configuration/agents-md).

## DEV-002 — Keep reusable change contracts in Git

- Date: 2026-10-10
- Status: accepted
- Decision: use a Markdown change plan with dependency-ordered tasks, allowed
  files, acceptance checks and an execution log for substantial work. Reuse
  an existing programme plan when it already supplies those fields.
- Reason: `.forge/` and `.loop/` contain ignored local run state. A small tracked
  contract lets another session resume work without reconstructing a chat.
- Consequence: [docs/changes/](docs/changes/README.md) holds reusable contracts;
  `KNOWN_ISSUES.md` remains the defect ledger. Tiny fixes do not need a ticket.
- Sources: [workflow](docs/changes/README.md), [forge](docs/FORGE.md),
  [loop](docs/LOOP.md).

## DEV-003 — Execute reviewed change plans sequentially on the local machine

- Date: 2026-10-10
- Status: accepted
- Decision: extend `scripts/loop.mjs` with one executable `luvani-loop` JSON
  block inside a tracked change plan. Use task dependencies, narrow write scopes,
  runner-owned checks, invocation deadlines and ignored local resume state.
- Reason: a green bug gate does not mean a feature plan is complete. The existing
  local CLI seam can perform planned changes without a VPS or a new scheduler.
- Consequence: no automatic staging, commits or destructive rollback. Failed
  patches survive for repair and review. Only a full green gate completes a run.
  Scope checks detect Git-visible violations after execution; they are not an
  OS sandbox. `/forge` and its pinned reviewers remain a separate workflow.
- Sources: [loop contract](docs/LOOP.md),
  [implementation and evidence](docs/changes/local-loop.md).

## UI-001 — Bundle C's vectors and keep motion tied to screen activity

- Date: 2026-10-11
- Status: superseded for C2 rendering by [UI-002](#ui-002--render-c2s-exact-figma-layers-through-the-shared-motion-engine); retained for the older C assets
- Decision: compile the original C illustration family to local Rive files with
  matching SVG stills. Reuse the existing native Rive runtime; pin the official
  web renderer and bundle its WASM. Ordinary UI transitions stay in Animated.
- Reason: the user requested continuous illustration movement, press depth and
  haptics, followed by a soft gradient sphere instead of the Figma ring/bar orb.
- Consequence: decorative loops run only on active foreground screens with
  reduced motion off. Confetti and UI events do not repeat independently.
  Measured input/output owns orb amplitude; actual session state owns its colour.
  Closed interests join the core first-practice brief and existing draft storage;
  no parallel navigator, policy, authentication service or progress store is added.
- Sources: [change plan](docs/changes/bold-rhythm.md),
  [asset provenance and rebuild](apps/mobile/assets/bold-rhythm/README.md).
- Update 2026-11-01: UI-002 left the compiled `.riv` files and the four onboarding
  Rive scenes unloaded, so they were deleted along with their renderers. The `.rml`
  sources and SVG stills stay; only the streak flame still plays through Rive.

## UI-002 — Render C2's exact Figma layers through the shared motion engine

- Date: 2026-10-14
- Status: accepted
- Decision: bundle C2's 127 exported SVG layers and assemble the authored
  compositions in one scoped `onboarding/motion/C2Scene.tsx` host. Use the
  existing Reanimated/`motion/drive.ts` path for closed 4.8-second Rest/Float
  cycles and the welcome logo's delayed 8.8-second ring rotation. Do not use
  older C Rive compositions as substitutes for the approved C2 artwork.
- Reason: C2 changed illustration geometry, mascot emotions, tutor portraits,
  the blue sphere and local motion variants. Exact layers preserve those shapes
  while a stable shared clock avoids whole-page loop transitions and resets.
- Consequence: no Expo SDK upgrade or additional motion runtime. Screen
  activity, AppState and live reduced motion guard each clock; reduced/unknown
  preference renders still art. Confetti and earned events remain one-shot.
  Existing navigation, draft/account storage, core learning policy and server
  admission remain authoritative. This decision does not establish native
  acceptance, legal review or production activation.
- Sources: [C2 design](DESIGN.md#14-october-2026--c2-bold-rhythm),
  [asset manifest](apps/mobile/assets/c2/manifest.json),
  [change plan](docs/changes/bold-rhythm.md).

The founder's 14 October question-illustration redraft extends this renderer
with an optional child-vector slot inside the same floated group. Custom local
question SVGs use stable geometry, memoized namespaced XML and the C2 palette;
they are explicitly distinguished from the original hashed Figma exports.
This reuses the existing clock, activity and Reduce Motion policy without a
new animation runtime, loader or presentation state owner. The cloud family
guides the new organic character style; a cloud is not required on every page.

The subsequent natural-gesture follow-up passes that same phase through an
optional `renderVectors` callback to reusable memoized semantic-part hosts inside
`C2Scene.tsx`. Absolute full-canvas parts rotate around source-coordinate joints;
held props and rear arms share a joint definition. This keeps the existing
lifecycle and motion import boundary while allowing purposeful gestures without
per-part clocks or rebuilding SVG XML. Baseline-corrected offsets preserve the
authored still pose; the shipped gestures use zero offsets. Continuous interval
geometry proofs cover rotation/scale/lift envelopes and the enclosing float.

The 15 October full-flow audit retains the same ownership: edit sheets suspend
their mounted parent scene, and disabled Next guidance uses the existing
button's reserved geometry. Earned-result reveal steps are monotonic across
motion-preference changes. Restart cleanup is awaited by its current auth or
bootstrap owner and preserves the draft until reminder cancellation succeeds;
no second cleanup queue, motion state store or navigation owner was introduced.


## UI-003 — Keep guest refusal and authenticated first practice in their existing owners

- Date: 2026-10-15
- Status: superseded for the guest first scene by [UI-011](#ui-011--guest-first-scene-one-scripted-café-exchange-before-sign-up) (2026-10-23); the guest conversation stays closed and the account handoff below remains the fallback
- Decision: preserve the closed production guest-live boundary and distinguish
  disabled anonymous admission from unsupported speaking. Offer the existing
  account flow deliberately for the former, retain the current answered draft,
  and complete authenticated setup through ProfileGate before the existing
  FirstScene entry. Actual guest completion, rather than accepted Terms,
  determines whether the first practice remains pending.
- Reason: connection retry alone cannot resolve an unsupported guest capability,
  and account creation cannot add a speech pipeline to a typed-only service.
- Consequence: no anonymous paid-admission implementation, new navigator,
  profile store or session policy. Existing profiles remain authoritative;
  completed guest adoption is retained. Runtime service activation and native
  acceptance remain separate from this source routing decision.
- Sources: [onboarding handoff](docs/ONBOARDING.md#account-handoff-when-guest-live-is-unavailable),
  [live entry](docs/LIVE_VOICE.md#c2-room-presentation),
  [change plan](docs/changes/bold-rhythm.md).

## VOICE-001 — Bound recognition repair to current conversational support

- Date: 2026-10-11
- Status: accepted
- Decision: interpret only close, unambiguous French sound-spelling matches to
  current support phrases; publish the same labelled interpretation to the learner
  and brain. Keep typed input, raw-input safety checks and grading ownership intact.
  Use no-reasoning GPT-6 Luna by default for live turns and frames, with explicit
  routing overrides retained.
- Reason: the user confirmed real speech but reported slow replies and beginner
  French recognition errors. Contextual repair adds no model round trip; a bounded
  synthetic comparison supports the latency setting without claiming broad quality.
- Consequence: this is not pronunciation assessment, certainty about intent or
  production voice acceptance. Conservative unmatched speech is left unchanged.
- Sources: [live voice](docs/LIVE_VOICE.md), [brain](docs/TUTOR_BRAIN.md),
  [verification plan](docs/changes/bold-rhythm.md).

## UI-004 — One design system: Bright Luvani (direction B)

- Date: 2026-10-19
- Status: accepted
- Decision: Luvani has one design system, direction B ("Bright Luvani"). It
  replaces the C2 "bold rhythm" look, the Luvani theme on the paywall and account
  screens, and the earlier revamp B composition. DESIGN.md is rewritten as that
  one system. Old token names (`boldRhythm`, `mainApp.light`, `boldType`,
  `paper.lineOnCard`) stay as aliases until their screens move (A2 parts, A3 nav).
- Reason: three systems running at once let the same role drift into several
  values, and the founder approved direction B as the single target.
- Consequence: screens are not restyled by this entry. Outfit stays the only
  face, the contrast floors stay, and dark mode stays off (`DARK_MODE_ENABLED`
  false, `mainApp.dark` kept). Superseded on dark mode by UI-008 (2026-10-20),
  which turns it on behind per-route pins. Learner-facing stages are Starter, Basics,
  Everyday, Chatting and Confident; CEFR stays internal.
- Sources: [DESIGN.md](DESIGN.md#one-system-bright-luvani), founder approval
  2026-10-19.

## UI-005 — Consolidate the tokens and allow one soft lift

- Date: 2026-10-19
- Status: accepted
- Decision: fold duplicate values into one each. Muted text #655F77 becomes
  `paper.inkSoft` #5C5A74. Hairlines #EADFCB and #DCD2C4 become one `paper.line`
  #F0E6D6. The C2 sand #EFE6D9 becomes `paper.inset` #F5EEE2. Add
  `paper.inkOnPastel` #4A4766, `colour.mintWash` #D4F5E5, `colour.mintWords`
  #1F7A52, `colour.bluePressed` #2A20B0 and the `pastel` table (butter, lavender,
  peach, sage). Add one shadow token, `shadow.lift` (y 12, blur 24, spread -16,
  ink at 0.45 via `liftInk`), for illustrated Explore cards only, reversing the
  no-shadow rule for that card. Type: `title` 34/38 ExtraBold, `heading` and
  `cardTitle` ExtraBold, new `eyebrow` 13/18 Bold. Radii unchanged.
- Reason: one value per role, and the B screens need a pastel secondary ink, a
  green that can letter words, a pressed blue and a lift for the Explore art.
- Consequence: every new text pair clears 4.5 (inkOnPastel 6.5 to 7.3 on the
  pastels, mintWords 5.3 on white and 4.5 on mintWash, inkSoft 5.8 on inset).
  The softer hairline sits a Delta-E of 5.8 off the ground, so the hairline's
  separation floor on the ground drops from 8 to 5; it is decorative and never a
  control's only edge. The French hero (34) may now equal the screen title
  rather than exceed it. `palette.test.ts`, `theme.test.ts` and `layout.test.ts`
  pin the new values.
- Sources: [DESIGN.md colour](DESIGN.md#colour), `apps/mobile/src/palette.ts`,
  `apps/mobile/src/theme.ts`.

## UI-006 — Five tabs: Today, Explore, Speak, Practice, Journey

- Date: 2026-10-19
- Status: accepted (lands in A3)
- Decision: the signed-in app moves from four tabs to five, labelled Today,
  Explore, Speak, Practice and Journey. Route names stay `Home`, `Explore`,
  `Tutor`, `Practice` and `MyFrench` so links and tests keep working.
- Reason: direction B gives exploring scenes its own home and names progress as
  a journey rather than a score.
- Consequence: the tab bar, its tests and the DESIGN.md tab table change in A3,
  not before. Profile still opens from the avatar and Friends stays a Profile
  route.
- Sources: [DESIGN.md composition rules](DESIGN.md#composition-rules).

## UI-007 — Phase B content honesty and the lock seam

- Date: 2026-10-20
- Status: accepted (Phase B, B0 to B6)
- Decision: a direction B artboard line with no data behind it is dropped or
  reworded, never filled. Today has no Coming up card until Phase C stores the
  event, its checklist and Not now. Speak's twist reads "Same scene, a bit less
  help" and is offered only when `replayRung` would really start with less help;
  authored twists wait for D2. "Comes up often" is hidden on Practice and Your
  fixes until Phase C stores a correction reason with each fix
  (`COMES_UP_OFTEN_ENABLED`). Explore's interest card says "picked for you",
  because interests are not stored. The scene preview says "might say" only
  over an authored opener bundled on the device, and "You could start with"
  everywhere else. Today's week says "minutes practised" (typed conversations
  have a length too) and "phrases saved" (a card added this week is not yet
  retained). A phrase says "Used n times" from its own counter, because nothing
  counts distinct conversations.
- Decision: lock badges come only from `access/featureAccess.ts`, which mirrors
  `purchases/featureLocks.ts` (`featureLockedNow`, failing open). No surface
  decides a lock inline; a route-less lock opens the Wall through `tapThrough`.
  Since 2026-10-29 (F910, founder decision 14) every badge names the plan that
  opens its feature, Core or Max, from `requiredPlan` (which reads
  `capabilitiesFor`), and every way to the Wall carries the feature:
  `Wall { entry: 'locked', feature }`, so the Wall opens on that plan with a
  short brief.
- Decision: stage words replace CEFR on learner surfaces. Starter (A0) and
  Basics (A1) name the stage on Journey, Speak and guided mission previews.
  "Starting out" stays only as Explore's tier filter and a daily scene's tier.
- Reason: Luvani never claims what it has not measured or stored, and a lock a
  learner meets must agree with the billing standing that decides it.
- Consequence: each Phase C store (events, correction reasons, interests) must
  bring its line back with a test, and a new lockable surface reads the seam.
  On 2026-10-22, Everyday (A2) joins Starter (A0) and Basics (A1) on Journey,
  Speak and guided mission previews, all read from `MISSION_LEVELS` and `stageOf`
  in `apps/mobile/src/scenes/scenePreview.ts`. On 2026-10-22 (mission spine B1),
  Chatting (B1) joins as the fourth mission stage; CEFR stays internal.
- Sources: [DESIGN.md composition rules](DESIGN.md#composition-rules),
  `apps/mobile/src/access/featureAccess.ts`.

## UI-008 — Canvas fidelity, dark mode from M3, and the Codex tab bar

- Date: 2026-10-20
- Status: accepted (fidelity rebuild, steps 0 to 13 on `claude/direction-b`)
- Decision: every direction B screen is rebuilt to its canvas artboard
  (https://claude.ai/artifact/KtAoFKnzU7SWjWq6fatA7A, version 1792530488-069b):
  layout, slots, type sizes, colours, radii, spacing and the canvas art. The
  artboard wins over DESIGN.md on layout; a slot with no data keeps its place
  and drops only the missing number. Phase B's reviewed wording stays
  ("saved", "practised", "Uses", relative days, commas for middots).
- Decision: dark mode returns for the main app (`DARK_MODE_ENABLED` true). The
  dark values are the Figma "M3 · Reviewed main app · Dark" page (file
  sjAwoGinWQKvhGrWbgMO18, node 307:364), already held in `mainApp.dark`: pastel
  tiles become M3's tints, the yellow hero becomes the M3 hero with a gold
  button, the ink primary becomes violet. Appearance follows the device, with a
  Settings row (Follow device, Light, Dark). Onboarding stays pinned light. The
  paywall keeps its current design and structure and only gains a dark variant.
- Decision: the tab bar is Codex's floating capsule (Figma `C2/Main2/Navigation`,
  node 292:1103): an ink capsule in both themes, a violet selected cell with a
  gold bulk glyph and a cream label, Codex's Iconsax icons, B's labels. Its strip of
  route ground is superseded by UI-017 (2026-11-01): the bar floats.
- Decision: three held cards show now with the data that exists. "Comes up
  often" uses error patterns with authored copy and never a count. Today's
  "Coming up" uses the latest remembered life event, with no countdown and no
  checklist; Not now hides it for the app session. Speak's topic chips use
  remembered interests and events, falling back to suggestions. Review keeps no
  count and no intervals. The live room's pill gives the scene's own length,
  never the allowance. A speaker on the learner's own line plays the tutor's
  voice, labelled "Hear it said". "Works offline once unlocked", "You asked for
  less help this time", "free" on Café basics and "free, offline" on live
  situations stay hidden until their data exists.
- Reason: the founder rejected Phase B because it did not look like the canvas,
  and asked for M3's dark mode and Codex's tab bar.
- Consequence: colours reach screens through `useB()` rather than static
  imports as each screen is rebuilt; every hex stays in `palette.ts`; contrast
  tests cover both themes; each step is proven by light and dark simulator
  screenshots beside its artboard before it is committed.
- Sources: founder answers 2026-10-20 (this session), canvas artboards, Figma M3.

## UI-009 — Direction B review decisions

- Date: 2026-10-21
- Status: accepted (founder answers to the fidelity review)
- Decision: Journey's "What you can do" shows no "n of 3 earned" count; abilities
  carry no count, as before. The live mic is green (mint, with ink on it), not
  the artboard's sun. Onboarding keeps no visible back button (F352); the
  phone's back gesture still works. (Superseded 2026-10-29 by the product
  review, LR-13, F915: setup steps after the first show a Back chevron, and
  browser Back steps back on web.) The age check stays after sign-up and the
  AI-partner consent stays where it is; moving either before the first scene is
  an age-policy change for another round. Profile's plan card may name the free
  plan's "5 free minutes of speaking each week", the plan's fixed allowance.
  Review's "I said it" shows words only, with no microphone glyph, because
  nothing records. The onboarding line "Speak when you choose" is approved.
- Reason: each artboard detail was weighed against an existing rule; the
  founder kept the rule except where the plan's fixed allowance is honest.
- Consequence: the review page lists these as decided; `live/liveRoomView.test.ts`
  pins the green mic and `review/cardView.test.ts` pins the said-it button.
- Sources: founder answers 2026-10-21, https://claude.ai/artifact/LBjptRAoaNZRy9ESMb229a.

## VOICE-002 — Speak the expected paths without a model round trip

- Date: 2026-10-22
- Status: accepted
- Decision: a scripted lesson speaks its opening line, good and partial answers,
  rescues and skips straight from the lesson through `scriptedSpeech.ts`, and
  calls the pipeline LLM only for a missed answer. A free conversation's first
  rescue on an exchange renders the hint quietly with no model call; a second
  rescue still asks the brain. The app records reply latency on the device.
- Reason: the market review (October 2026) found reply speed and being talked
  over while thinking are among the most common complaints about AI tutors. A
  model round trip of three to five seconds sat in front of every scripted line
  and every rescue, and could only paraphrase lines the script already held.
- Consequence: scripted speech is exact and cache-warm, so it is near-instant
  and costs no LLM tokens. Free-conversation reply latency is unchanged by this
  decision; streaming the brain turn is the next step and is not claimed here.
  Phone-audible latency still needs a device run to measure.
- Sources: [pedagogy](docs/PEDAGOGY.md#the-rescue), [live voice](docs/LIVE_VOICE.md).

## VOICE-003 — Stream the conversation turn and speak its reply early

- Date: 2026-10-22
- Status: accepted
- Decision: on OpenAI, a live conversation turn streams. `TurnSchema` orders
  every field the spoken line depends on before `sceneReply`; once that field
  closes, the validated leading fields reach the worker, which runs the usual
  integration, recast and output guard on them and speaks. The full turn still
  drives state, profile, checkpoint and the published view, with the same words.
- Reason: free-conversation replies (every mission, so every new learner) waited
  for the whole structured turn, about 5 to 6 seconds, before any sound. The
  spoken fields are a fraction of the turn, and the rest is only shown or stored.
- Consequence: speech now begins before the durable checkpoint ACK, which
  reverses the "checkpoint before delivery" acceptance recorded in
  docs/changes/bold-rhythm.md. Safety validation of everything spoken still
  happens before delivery. A turn that fails after its reply was heard keeps the
  heard reply. Field order in `TurnSchema` is now part of the contract. Measured
  phone-audible latency still needs a device run.
- Sources: [live voice](docs/LIVE_VOICE.md), `packages/brain/src/llm/spokenFields.ts`,
  `services/tutor-agent/src/convo.ts` (`speakEarly`).

## VOICE-004 — Score pronunciation beside the turn, never in front of it

- Date: 2026-10-22
- Status: accepted
- Decision: a scripted lesson grades and answers a spoken turn on its words
  alone. Pronunciation is scored in the background, only when the learner said
  the lesson's reference line, and the result is added to the session's evidence
  with core's pure `addPronunciation`, read by the end card. A finishing lesson
  waits at most 2.5 s for scores in flight. Live audio for the paid Speechace
  route is converted in process (`services/shared/liveScoringAudio.ts`).
- Reason: trustworthy pronunciation feedback is the product's headline
  difference, and it was switched off because awaiting the score added up to
  ten seconds of silence per turn (F623) and the decoder it needed could not be
  deployed (F805). Words-right and sounds-right are separate questions
  (PRODUCT.md), so a score should never change a grade after the learner has
  been answered.
- Consequence: a low live score no longer holds the rung by turning a right
  answer into a partial one; it shows up as the end card's one focus sound
  instead. Scores that arrive late are reported as not assessed rather than
  awaited. `LUVANI_AUDIO_SCORING` stays off by default until a real-learner run
  is reviewed, and production activation is blocked on F863 (the paid lesson
  quote prices no scoring).
- Amended 2026-10-22 (F866): free conversation (missions) is scored the same
  way. The only reference text a mission has is the full line the tutor hands
  over on the second rescue (assistance depth 2), so a spoken turn is scored
  only while that line is shown and only when the learner said it (exact,
  fillers or one recognition slip). The brain answers without waiting, a
  finishing conversation waits at most the same 2.5 s (not after a safety stop,
  a terminal failure or near the hard limit), and the recap carries one focus sound. One flag
  covers both session kinds, so production startup refuses it unless the lesson
  and the convo quote bindings both declare a scoring component.
- Sources: [pedagogy](docs/PEDAGOGY.md), F623, F805 and F866 in
  [known issues](docs/KNOWN_ISSUES.md).

## VOICE-005 — Speak once the reply's French has streamed; priority tier is opt-in

- Date: 2026-10-22
- Status: accepted
- Decision: the streamed live turn hands over to speech when `sceneReply.fr`
  closes instead of the whole `sceneReply`. Its `frWritten` and `en` are display
  only and arrive with the full turn, which guards them before anything is shown.
  The early output guard now checks exactly what is spoken (the reply's French,
  the coach line and the narration). `OPENAI_LIVE_SERVICE_TIER` sends OpenAI's
  `service_tier` on the live turn and frame only, off by default.
  `scripts/measureLiveTurn.mjs` measures time to each spoken milestone.
- Reason: after VOICE-003 about 2 s still passed before the spoken fields
  arrived. Measured on gpt-6-luna over 24 synthetic mission turns per run
  (`docs/live-latency-evidence/`):
  - First token is about half the wait (p50 about 0.9 to 1.0 s).
  - Coaching costs 0.4 to 0.7 s on turns with an error.
  - The reply's unspoken English costs p50 97 to 116 ms per turn, now removed.
  - With the default tier, the spoken fields arrived at p50 2035 ms before the
    change and 1573 ms after. Most of that difference is a faster API window:
    measured within each run, the code change saves about 0.1 s.
  - `service_tier: priority` brought the spoken fields to p50 1247 to 1249 ms
    (p95 1583 to 2162) and the full turn to about 2.1 s, by decoding about twice
    as fast.
- Declined, with numbers:
  - Reasoning effort `low`: first token 4.6 s. Effort stays `none`.
  - Leaving verbosity unset: speech at 2.3 s, more output. It stays `low`.
  - `gpt-5.6-luna`: no faster and twice the price.
  - A tighter coach contract (at most two findings, shorter why): more coach
    output, not less.
  - Starting TTS on the reply's first sentence: p50 0 to 49 ms over the
    `fr` hand-over, for a recast and guard redesign.
  - Prompt trimming: the cache hit rate is 0.92 to 0.96.
  - `assessment` and `coach` stay before `sceneReply`: the coach line's
    speaking and the recast depend on them.
- Quality: the brain-playground eval was run before and after (16 cases,
  gpt-6-luna) and again with priority. All three runs had 0 hard failures. The
  priority run's one expectation miss is a typographic apostrophe in
  "T’as faim ?" against a straight-quote regex. The prompt did not change, and
  coach items per turn, coach lines and reply length were unchanged across runs.
- Consequence: if the full turn's guard rejects the English after the French
  was heard, or the turn fails after early speech, the heard French is shown
  with no translation. Priority tier is billed at OpenAI's higher rate, so the
  founder decides whether to set it. These are model-side timings only.
  Recogniser, TTS first audio and phone playout still need a device run
  (`[luvani:live] reply-latency`).
- Sources: [live voice](docs/LIVE_VOICE.md), `packages/brain/src/llm/spokenFields.ts`,
  `packages/brain/src/llm/openaiResponses.ts`, `scripts/measureLiveTurn.mjs`.

## UI-010 — Beta report route by mail, and listen only on the voiced grant

- Date: 2026-10-22
- Status: accepted
- Decision: "Report this reply" on both end cards opens the learner's own mail
  app to the support address. The flag in the live room never leaves the app: it
  saves the report, and the recap or lesson summary opens the mail sheet by itself
  when the session ends, because opening Mail mid session drops the room (web
  unloads the page and LiveKit disconnects; iOS has no background-audio mode). The subject carries only the
  session id and app version (`settings/reportMail.ts`), and there is never a
  body. Listen only is the voiced `convo` or `lesson` grant with the microphone
  kept closed (`listenOnly` on the route and on `useLiveSession`), offered as a
  third choice on the Tutor tab and a third lesson tile on the Scenes screen. It
  is not a new `LiveMode`.
- Reason: the closed beta needs a way to flag a bad tutor reply, and Luvani
  keeps no transcript, so a report is only useful with a reference that matches
  it to the usage ledger and worker logs. That reference is the one exception to
  `openMail`'s no-prefilled-text rule. Learners in public cannot speak aloud
  (PRODUCT.md: never require it), and the typed grants also silence the tutor,
  while the room's Type control already keeps the voice on with the mic off.
- Consequence: the three rules for a reporting route in
  [PRIVACY_AND_SAFETY.md](docs/PRIVACY_AND_SAFETY.md) are met for the beta: no
  transcript, an on-screen "not an emergency line" and a two-working-day reply
  promise, and the founder as the accountable reader. A staffed in-app workflow
  is still owed before public launch. Listen only sends nothing new to the token
  server or agent; `live_session_finished.voice` stays true because the tutor
  spoke.
- Sources: [risk register](docs/RISK_REGISTER.md),
  [live voice](docs/LIVE_VOICE.md), founder answers of 22 October 2026.

## VOICE-006 — The onboarding goal colours the tutor's free choices only

- Date: 2026-10-22
- Status: accepted
- Decision: the learner's onboarding goal (`LearnerGoal`: food, trip, family,
  moving, work, because) rides `LearnerProfile.memory.goal`, beside `name` and
  outside the remembered facts. `snapshotFor` sets it on every path, so it is
  sent when memory is paused and on the free tier. The brain turns it into one
  fixed `LEARNER GOAL:` line in the turn context (none for `because`), which
  tells the tutor to take examples and small talk that are its own choice from
  that part of life, and never to steer a scene away from its own goal. Core's
  `nextScene` orders the suggested next scene by goal; it never gates a scene
  or changes the level.
- Reason: it is an onboarding answer, like the name, not something the tutor
  learned in a session, and the first-practice brief already sends it to every
  learner. Reusing the name's seam costs no new token field.
- Consequence: `repairProfile` keeps only a known goal tag. The line is the
  same bytes for the same state, so it does not disturb the frozen prefix.
  The token server passes the snapshot through unchanged.
- Sources: `packages/brain/src/prompt/turnContext.ts` (`GOAL_FRAMING`),
  `apps/mobile/src/profile/memory.ts` (`snapshotFor`).
- Amendment (2026-10-22): the goal can be changed or cleared from Learning
  preferences through `withOnboardingGoal`. It is clocked as the
  `onboardingGoal` preference field, so a newer change or clear wins across
  devices instead of the answer merge's non-null-beats-null. The seeded
  `learnerGoals` line (`SEEDED_GOAL`) is deliberately left alone: it is the
  learner's own sentence, editable on Tutor memory.

## VOICE-007 — Lay a consented speech dataset's groundwork, inert until legal review

- Date: 2026-10-22
- Status: accepted (groundwork only; collection is not decided)
- Decision: build, switched off, the parts of a consented, teacher-rated dataset
  of English speakers saying known French lines. A clip qualifies only where
  VOICE-004 already scores: a spoken lesson turn where the learner said the
  reference line. It is offered where the score settles, so vendor scores travel
  with it. The tutor agent offers a clip to a `ClipSink` only when
  `LUVANI_SPEECH_DATASET=1` and `LuvaniTutor.datasetConsent` are both true. The
  default sink does nothing, and no production code sets the consent bit, a
  readonly constructor option: the token server does not sign it, `agent.ts`
  does not pass it, and a source-scan test fails if anything does. The app's consent is
  separate from usage data, versioned, literal-true only, device-local for now,
  and its Settings switch is hidden behind `SPEECH_DATASET_ENABLED = false`.
  Migration 42 (`speech_dataset_clips`, metadata only, service role only, no
  transcript column, expiry at most 24 months) is prepared and not applied. A
  local, offline tool (`npm run rate:speech`) lets teachers rate clips and
  reports agreement (weighted kappa) and calibration (Spearman against the
  vendor).
- Reason: the market review of 2026-10-22 named this dataset as the most credible
  moat, and Microsoft says Azure struggles with French nasal vowels and liaison.
  The privacy doc promises that live audio is never stored and treats any kept
  recording as an escalation before a branch. So the design and the safe parts
  are built now, and the promise stays true until a legal review changes it.
- Consequence: activation needs, in order: legal review and a DPIA; the policy
  and privacy-doc changes with their pinned tests (and naming the scorer the
  notice already gets wrong, Speechace against the TonePerfect default); rater
  DPAs; a server consent record; clip inserts the database itself refuses
  without a live consent; the signed consent bit; an uploader that converts to
  16 kHz; a private bucket; withdrawal, expiry and erasure sweeps that delete
  the object before the row; a rater-export record; export; the migration
  applied live; then both flags on. The full list is in the change doc. Withdrawal will delete clips, and the disclosure must
  say that aggregate calibration already made is not unpicked.
- Sources: [speech dataset change](docs/changes/speech-dataset.md),
  [privacy and safety](docs/PRIVACY_AND_SAFETY.md), VOICE-004 above.

## VOICE-008 — Price a live minute from measurement; drills on Luna; never pay twice for a line

- Date: 2026-10-23
- Status: accepted
- Decision:
  - `DEFAULT_COST_MODEL` is re-priced from rates and usage measured on
    22 and 23 October 2026 (`docs/cogs-evidence/`). STT is $0.009 a minute,
    LLM $0.006, TTS $0.109 per minute of tutor speech, and tutor speaking
    share 0.25. Scoring is unchanged.
  - Post-session drills move from gpt-5.6-terra to gpt-6-luna
    (`OPENAI_DRILLS_MODEL`). Memory extraction stays on terra.
  - Free-conversation lines replay from a per-session memory memo instead of
    a second synthesis.
  - Authored voice-cache entries no longer expire.
  - Each session prints one numbers-only `[luvani:cost]` line.
- Reason:
  - The market review compared about $0.058 a minute with Duolingo's under
    $0.01 a call. That figure was stale in both directions:
    - The LLM line priced a Claude talker, but live turns on gpt-6-luna
      cost $0.0003 each.
    - STT priced a batch rate.
  - Measured, today's configuration cost about $0.064 a mission minute.
  - The largest LLM item was the drills call, $0.086 a session on terra.
    On Luna it costs $0.005, and the drill eval was 25/25 clean against
    23/23 on terra (`analyst-samples.md`).
  - Production also re-synthesized every Hear tap and started every
    container with an empty voice cache.
- Measured, per mission minute:

  | Component | Before (model) | Measured before | After |
  |---|---|---|---|
  | STT | $0.0043 | $0.0090 | $0.0090 |
  | LLM | $0.025 | $0.0219 | $0.0057 |
  | TTS | $0.0225 | $0.0273 | $0.0273 |
  | Scoring | $0.006 | $0.006 | $0.006 |
  | Total | $0.0578 | $0.0642 | $0.0480 |

  - A lesson minute comes to about $0.012 to $0.014 once the voice cache is
    on a volume.
  - The replay memo's saving is not modelled until beta tap rates exist.
- Declined, with numbers:
  - **Routing simple beginner turns to a cheaper model.** gpt-6-luna is
    already the cheapest model priced in `pricing.ts`. Live turns are
    $0.0014 a minute, so even a free turn saves less than that. It would
    also need a new activity and paid-quote bindings, and would lose Luna's
    verbosity and effort settings.
  - **Smaller live prompts.** The cache hit rate is 0.92 to 0.96 (VOICE-005),
    and the uncached input is about 290 tokens a turn.
  - **Pausing STT while the tutor speaks.** It would break barge-in.
- Founder decisions still open:
  - **Flash v2.5 for conversation lines only**, while scripted lines stay
    on v2. It halves TTS to about $0.0136 a minute, and a mission minute
    would come to $0.034. The blind check is at
    `~/Developer/StartUps/listening/tts-blind-check-2026-10-22/`, with its
    key in `docs/cogs-evidence/tts-blind-check/`.
  - **The Railway volume for `TTS_CACHE_DIR`**
    (`docs/changes/beta-launch.md`). It is a launch blocker for this cost
    model: the 0.25 speaking share assumes lessons replay authored lines.
    Without the volume a lesson minute costs about $0.075.
  - **Re-binding the paid drills quote to gpt-6-luna** before deploying.
  - **A Deepgram plan.** The $0.0048 promo has no end date.
  - **Under $0.02 a mission minute.** Flash alone does not get there. It
    takes Flash plus the promo on a 1× voice (about $0.022 without scoring),
    or a different TTS vendor, which would give scripted and conversation
    lines two different voices.
- Consequence:
  - The margin floors in `meter.test.ts` are re-baselined. Those that only
    held because costs were high now carry the new values, and no
    protective floor was lowered. `moneyUntouched.test.ts` is re-pinned
    for `meter.ts`.
  - The 2x voices (emilie, sarah) cost a third more than the roster mean
    on TTS.
  - Real-call spend for this work was about $0.53
    (`docs/cogs-evidence/spend.md`).
- Sources: `docs/cogs-evidence/` (`before-after.md`, `rates.md`,
  `analyst-samples.md`), `scripts/measureSessionLlm.mjs`,
  `scripts/ttsBlindCheck.mjs`, `services/tutor-agent/src/ttsCache.ts`,
  `packages/core/src/metering/meter.ts`. Founder answer of 23 October 2026.

## VOICE-009 — Flash for conversation lines is a switch, off until the founder has listened

- Date: 2026-10-23
- Status: accepted (the switch). Turning it on is still open.
- Decision: `LUVANI_CONVERSATION_TTS_MODEL=eleven_flash_v2_5` sends
  free-conversation tutor lines to ElevenLabs Flash v2.5. These are the lines
  the brain writes, which are not authored. Every authored or scripted line
  stays on `eleven_multilingual_v2` and its disk cache whatever the setting.
  Flash uses the same voice, settings, format and streaming latency. Unset
  means off, which is today's behaviour. Any other value refuses to start.
  The fish vendor ignores the setting.
- Reason: the conversation reply is the only TTS a mission pays for on every
  turn. Measured on 23 October 2026 on alexandre, Flash costs half as much
  and starts sooner:
  - First audio, 18 requests each, streaming at latency setting 3: Flash p50
    126 ms (p90 131) against v2 p50 350 ms (p90 401).
  - Credits: 174 for Flash against 348 for v2
    (`docs/cogs-evidence/flash-latency-2026-10-23.json`).
  - At the VOICE-008 rates, a mission minute falls from $0.048 to about
    $0.034.
  - What a beginner hears is the founder's call, so the switch ships off.
- Consequence:
  - **Before turning it on:** the founder runs the blind check at
    `~/Developer/StartUps/listening/tts-blind-check-2026-10-22/` (key in
    `docs/cogs-evidence/tts-blind-check/`).
  - **Paid quote:** the paid TTS quote needs an `eleven_flash_v2_5` component,
    or conversation lines are refused as quote-mismatch
    (`deployment/PAID_ADMISSION.md`).
  - **Cost model:** `ttsPerMin` in `meter.ts` gets re-priced through the
    money process.
  - **Two models in one session:** scripted and conversation lines then come
    from two models of the same voice.
  - **Tracking:** with the switch on, `[luvani:cost]` adds
    `ttsCharsBilledConversation`, so the beta can price each tier.
- Sources: `services/tutor-agent/src/ttsCache.ts` (`route`),
  `services/tutor-agent/src/voice.ts` (`buildTTS`),
  `services/tutor-agent/src/voiceConfiguration.ts`, VOICE-008.

## VOICE-010 — Give beginners time to finish a sentence before their turn ends

- Date: 2026-10-23
- Status: accepted
- Decision:
  - **Rung-based pause floor.** Rungs 1-2 (A0-A1) get an endpointing
    `minDelay` of 1,200 ms; rungs 3-4 keep 400 ms. A session with no signed
    `startRung` is a beginner. `maxDelay` is pinned at 2,500 ms.
  - **The floor rises after a cut-off.** A cut-off is the learner starting to
    speak within 1,500 ms of a committed turn, before the tutor began its reply.
    Each one adds 400 ms for the rest of the session, capped at 2,000 ms.
  - **"Give me a moment" also holds the end of the turn** at 2,500 ms until the
    learner's turn completes or the grace ends. No new UI or protocol tag.
  - **The hold is capped.** Taps on one exchange can defer the rescue for at
    most `MOMENT_HOLD_CAP_MS` (60 s) from the first tap. A tap past the cap only
    restarts the ordinary window, like a keystroke. "Aide-moi" during a hold
    still rescues at once, and the first conversation rescue stays quiet.
  - **A sound that never became a turn re-arms the rescue** when it ends,
    instead of switching the clock off for good.
  - Policy lives in `services/tutor-agent/src/thinkingTime.ts`. `agent.ts`
    applies changes with `session.updateOptions({ turnHandling: { endpointing } })`
    only when the value changes.
- Reason:
  - Being cut off mid-thought is a top complaint about AI tutors.
  - The 400 ms floor did nothing: Silero's 550 ms end-of-speech silence
    shadows it, so turns ended about 470 ms after the audio stopped.
  - SDK 1.9 builds a local audio turn detector by default. On six French
    clips with a 1 s mid-sentence pause it held 4 of 6. Without its native
    binding or a job executor it holds none. Its scores sat near the 0.285
    threshold, so the floor has to work without it.
- Measured (`docs/live-latency-evidence/2026-10-23-pause-endpointing.md`):
  - 1.0 s pauses: cut off today in 2 of 6 (model) or 6 of 6 (no model);
    at 1,200 ms, 0 of 6 either way.
  - 1.5 s pauses survive only from the 2,000 ms floor, and 2.0 s pauses only
    under a moment hold.
- Latency cost, last voiced audio to commit (p50 on the same clips):
  - Rungs 1-2: +624 ms (466 to 1,090 ms) when the turn really has ended.
  - +1,024 ms after one cut-off; +1,424 ms at the 2,000 ms cap.
  - 2,390 ms during a moment hold, which the learner asked for.
  - Unchanged at 2,500 ms when the audio model holds the turn.
  - Rungs 3-4: unchanged.
  - A lesson may run preemptive generation once more per held pause; the
    framework caps that at three a turn.
- Deferred:
  - Tap-to-send (manual turn mode with an auto-send cap). Built as VOICE-019.
  - Merging a fragment that was already cut off with its continuation.
  - Field calibration with real beginners in the beta. The clips are one
    sentence in synthetic voices.
- Consequence:
  - Tests: `thinkingTime.test.ts`, `pauseEndpointingSdk.test.ts` (a real
    `AgentSession`: one turn at rung 1, two at 400 ms), the VOICE-010 blocks in
    `convo.test.ts` and `tutor.test.ts`, and `agentWiring.test.ts`.
  - Founder steps: deploy the tutor agent (no app change, no migration), and
    grep the Railway worker logs for `local-inference native binding` to learn
    whether the audio detector is live.
- Sources: `scripts/measurePauseEndpointing.mjs`, `docs/LIVE_VOICE.md` "When the
  learner's turn ends", `docs/PEDAGOGY.md` "The rescue". Founder answers of
  23 October 2026.

## UI-011 — Guest first scene: one scripted café exchange before sign-up

- Date: 2026-10-23
- Status: accepted (reverses UI-003 for this scene only)
- Decision: before an account exists, a learner may do one five-turn scripted
  café exchange (`GUEST_CAFE_SCENE`, five reviewed `cafe-01` turns), by voice
  or by typing. Production opens it only with `LUVANI_GUEST_SCENE=1` on the API
  and the tutor roles. The rules:
  - No language model. A missed answer gets the scripted rescue, and the room
    builds no LLM client and no scoring.
  - A server-fixed 180-second ceiling.
  - Memory locked.
  - One scene per installation per 30 days, the existing three guest starts per
    address per day, and a service-wide daily ceiling,
    `LUVANI_GUEST_SCENE_DAILY` (default 24), booked when the worker claims the
    room.
  - Voice runs through the paid voice proxy behind a guest scene gate. The gate
    admits only Deepgram STT, capped at 180 s in total, and ElevenLabs TTS of
    the scene's exact scripted lines in the signed voice. Every other effect is
    refused.
  - On sign-up, the server returns the scene turn ids the learner answered, and
    the phone writes those lines to the phrasebook. The server record then
    shrinks to the owner binding and expires after 48 hours.
  The guest conversation (`convo`) stays closed in production. UI-003's
  account handoff is still what a learner sees when scenes are off, the day's
  places are spent, or this phone already had its scene.
- Reason: the market report (section 7, "Now") asks for the first French reply
  before account creation. UI-003 closed guest live for these reasons:
  - there was no guest principal in the paid ledger;
  - an LLM conversation of 5 to 20 minutes cost up to about $1 a guest, with no
    quote;
  - the only device signal is a forgeable installation id;
  - pre-account audio was not yet disclosed.
  A scripted scene removes the model and its cost, and the proxy gate bounds
  what the worker can spend. The daily ceiling, not the device claim, is the
  money limit. Read-only reviews by security-engineer and
  database-security-architect (2026-10-23) agreed with the shape and set the
  must-fix list that the change plan carries.
- Consequence:
  - The installation claim is a courtesy limit. A reinstall, cleared app data
    or a script gets past it. DeviceCheck or Play Integrity waits for the store
    accounts.
  - Worst case is about $0.50 a scene (a cold voice cache on all 48 allowed
    TTS calls in a voice that bills twice), so the default ceiling costs at
    most about $12 a day. With the voice cache warm, a scene costs about $0.03.
    It sits outside SQL paid admission, like guest speech (D13), and must be
    added to the launch exposure.
  - The `tokens.ts` money pin was re-pinned on 2026-10-23 for the scene
    signing. No allowance, debit, price or trial logic changed.
  - No Supabase migration.
  - The privacy notice names the pre-account processing.
- Sources: [change plan](docs/changes/guest-first-scene.md),
  [onboarding](docs/ONBOARDING.md),
  [runbook](docs/BACKEND_RELEASE_RUNBOOK.md#guest-first-scene-ui-011-23-october), founder approval
  of 23 October 2026.

## UI-012 — Today leads with one ordered path, and review comes back to Today

- Date: 2026-10-29
- Status: accepted (founder decision 6, LR-17). Reverses UI-008's "review is
  off Today" (`NextTaskCard`'s `!vivid && review`), on purpose.
- Decision: Today leads with "Today's path", drawn in Luvani's route motif
  (`home/RoutePath.tsx`, the wall trial route's dots and line): retry your last
  fix ("About 30 seconds", only when there is a fix), the next scene (its own
  estimate, or the plans, starter or offline lead in its place), and say
  today's phrase ("About 2 minutes"). A "Review N phrases" row ("About 2
  minutes") joins the path only when Review would deal cards, counted by
  Review's own `dealForTier`, so a free learner with only conversation phrases
  due is offered nothing. Today's three, Coming up and the week sit under it.
  The 30-second and 2-minute times are stated estimates, said with "About".
- The lead is one rule, `todayLead` (`practice/nextTask.ts`): plans when a
  trial cannot start a session (exhausted or insufficient, F651), ahead of the
  starter card (F936); then the starter card, then offline, then the scene.
  The unused `homeActionFor` was deleted. "See plans" is drawn only on the
  free plan (F935).
- Reason: seven blocks of equal weight said nothing about what to do first,
  and due review never appeared on the page a returning learner opens.
- Consequence: the wall still draws its own copy of the route; moving it onto
  `RoutePath` needs its Apple 3.1.2 price pin repointed by its owner. F934.

## UI-013 — Scene art above the words on phones, portraits, roles and a production-only legal note

- Date: 2026-10-29
- Status: accepted (founder decisions 23 to 26, Stream E of the product review).
- Decision:
  - **Scene cards (23, F920).** Today's and Speak's scene cards keep the café
    beside the words only from 400pt of card width; below that, or at large
    text, it sits in a band above full-width words.
  - **Legal note (24, F929).** "Our privacy policy and terms still need legal
    review before Luvani can be released." shows only in development and
    staging builds (`EXPO_PUBLIC_LUVANI_BUILD_PROFILE` set per EAS profile),
    never in production or on the hosted page. The review itself stays on the
    release gate (docs/RELEASE_GATE.md).
  - **Portraits (25, F945).** Each tutor shows their own portrait from
    `onboarding/tutorPortraits.ts` on every surface where the tutor is known;
    the orb stays only before a tutor is chosen. The portrait is decorative,
    so its ring is held to 3:1 against the surface, not against the portrait.
    Revert is one swap per call site if the founder finds it off-brand.
  - **Roles (26, F942).** One line, "{tutor} plays {part}.", from the
    mission's `tutorPart`, shows on the scene preview and before the
    narration; narrations keep their character names.
- Reason: the review found art over the title, an internal note shown to
  learners, six tutors drawn alike and a character never introduced.
- Consequence: free-talk and other seeds carry a tutor-only `brief`, so
  only a short title is ever shown or spoken (token server, agent, app;
  deploy token server, then agent, then app).

## UI-014 — The live room is face to face with a notebook (direction D)

- Date: 2026-10-29
- Status: accepted (founder, on the direction board; build not started). Plan:
  `docs/changes/live-room-d.md`. Board:
  https://claude.ai/artifact/6GWKSY3gHZsoRKhtU63A5B (D and D in dark).
- Decision: the live room keeps its blue ground in both themes (UI-008) and
  becomes:
  - **Top:** the tutor's live portrait. Rings driven by the real sound level
    say who is talking (sun: the tutor, mint: the learner).
  - **Goals:** stamps under the title, with the current goal's short label.
  - **Bottom:** a notebook sheet on the theme ground. It grows upward as the
    scene goes on. The newest tutor line is set large with its English;
    older lines shrink to French only. The learner's lines carry the sun
    mark, and each recast sits in the margin with the toast mascot.
  - **Mic:** the cloud mascot is the mic and listens with the input level.
  - **Room menu (`…`):** Show every line, Quiet voice, Tap to send and
    Report this reply move out of the header row into it.
  - **Help:** unchanged apart from the toast peeking over the sheet.
- Removed as distracting, with their jobs kept elsewhere: the visible orb
  caption (kept as a spoken live region), the toggle text row, the report disc,
  the English on older lines and the long goal sentence.
- The motion rule in `DESIGN.md` "What never moves" is amended. Inside a live
  room, the portrait's level rings, the cloud mic and the toast's peek also
  move. Nothing is heard or felt in the room, as before. Reduced motion keeps
  the expressions and drops the movement.
- Reason: the room read as a chat log with no focal point (2026-10-29
  assessment). The founder chose B as the base with C's script, margin fixes
  and cloud mic and A's goal stamps, and asked that distracting words go
  without losing a core feature.
- Consequence:
  - The room builds on Stream E's portraits and role line (UI-013), now on main.
  - The room's goals are brain frame beats (144 across 31 missions). Their
    short labels live in a core-only lookup keyed by mission and beat, with a
    fallback to `goalEn`, so no wire change or agent redeploy. The build lands
    only after the founder approves all 144 labels (founder, 2026-10-30).
  - The voice rings reuse `LevelRing` and `LEVEL_RING`, and the portrait ring
    stays `PORTRAIT_RING`, rather than new tokens.
  - The mascots become shared art with palette tokens.

## UI-015 — Today is A's morning sky over today's path, with chunky stat tiles

- Date: 2026-10-31
- Status: accepted (founder: the A × Today mix on 2026-10-30, the chunky stat
  tiles on 2026-10-31). Plan: `docs/changes/today-sky.md`. Board "A × Today
  (chosen)" on https://claude.ai/artifact/8hQGYBiERChAzbtXjN82Dc.
- Decision: Today opens on a sky band and then today's path.
  - **Sky:** a ground, a sun or moon and two clouds that follow the hour
    through one pure rule, `skyView(hour, mode)`: morning 05 to 12, afternoon
    12 to 18, evening 18 to 22, night 22 to 05. A `sky` palette group holds
    the colours no other token had.
  - **Greeting:** "Bonjour, Name." until 18:00 and "Bonsoir, Name." after,
    through `greetingWord`. This supersedes direction B's one word all day.
    The profile button sits in the sky.
  - **Stat tiles:** three chunky tiles under the greeting, each a solid card
    with a 4pt lip like a game button, a coloured coin, a big number and one
    word: streak days, minutes against the goal, level. "Start" over "today"
    with no streak, and "<1" with "/10" under a minute (founder, 2026-10-31),
    so no nought is ever drawn. Same data, spoken labels and taps as before.
    The nudge sits in the sky under them (founder, 2026-10-31).
  - **Hero:** one card overlapping the sky is the first stop of today's path
    (UI-012 order): the fix when there is one, otherwise the `todayLead`
    lead, in every lead state. One primary action; Type instead is kept.
  - **Below:** the remaining stops as flat rows on the route rail, then
    Today's three, Coming up and the week, each one card under an outside
    title. No card sits inside another card.
  - **Kept:** the icon tab bar (`LuvaniTabBar`, `tabBarModel`).
- Not taken: A's sideways rail (it hides the third item) and text-only tabs;
  mascots in the sky for now (the Cloud is on main since D landed; a later
  follow-up).
- The motion rule in `DESIGN.md` "What never moves" is amended. On Today the
  clouds drift in once on arrival and the flame pops once when today's streak
  ticks, beside the numbers that already counted up and the ring that already
  filled. The greeting stays still. Nothing moves under reduced motion.
- Reason: Today read as a stack of cards under a header, with no focal point
  (2026-10-29 assessment). The founder chose A's sky and its first-stop hero
  over today's path, and then asked for the stats to feel like a game.
- Consequence:
  - `TabHeader` leaves Today only; the other tabs keep it.
  - `game/TodayHero.tsx` and the `StatRow`/`StatTile` card are replaced by
    `game/StatTiles.tsx`, which keeps Home's game-layer refresh on focus and
    at the day's turn, the count-up rules (`useHomeDraw`) and the states.
  - The lead bodies draw on the hero's ground instead of their own cards.
  - The `sky` group sits beside D's `mascot` group, and the evening sun
    reuses `mascot.cheek` rather than repeating its value.

## UI-016 — Every drill and practice surface is one frame, one sheet and one ending (B v2)

- Date: 2026-10-31
- Status: accepted (founder picked B on the drill board and approved the B v2
  boards: "Build it"). Plan: `docs/changes/drill-b.md`. Board:
  https://claude.ai/artifact/XAZR2pptSi5YgH4ncZTXiK, page "B v2, every surface".
- Decision: the 8 drill kinds, own words, Review, the sound drill, Sound Check,
  Fixes and Fix your line share one set of parts:
  - **Frame:** close and the living bar (no digits, sun glow on a run), a stage
    band on the family tint with the eyebrow and prompt, the answer area on the
    ground, and one primary pill with a 4pt lip.
  - **Families:** Choose lavender, Build butter, Write sage, Speak peach,
    Review butter, from existing pastel tokens (`drillStage`).
  - **One tile** (today-sky's `LipTile`) for options, word chips, review
    grades, the Fixes buttons and end tiles; one lip field; one mic.
  - **One sheet in four tones** (right mint, nearly butter, a calm miss with a
    Notice tip, own words), with every rule and string of `answerSheet.ts`
    kept.
  - **One end scene** for every sitting, dark aware, with Today's stat tiles,
    the phrases marked settled or still settling, and "Practise the one still
    settling" (LEARN-018).
- Cloud appears at moments only: on the right sheet, beside the mic while a
  speak drill listens, and at the end. Never on the question (founder,
  2026-10-31).
- Reason: practice surfaces had three tile systems, a light-only end card and
  no shared frame. The founder asked for B on every practice page, made more
  alive.
- Consequence:
  - `OptionCard`, the tap-translate tile styles, Review's grade tiles and
    `EndCard` are removed. `BButton` leaves practice surfaces only.
  - The dark primary stays `primary` (brand blue) rather than the boards' sun,
    so the drill matches every other dark screen (UI-008). A decorative
    `primaryLip` token pair is added.
  - Motion reuses `Enter`, `PopIn`, `LevelSquish`, `CountUp`, `TokenFlight` and
    `PopOnce`; confetti only at the end; all of it off under reduced motion.

## UI-017 — The tab bar floats: only the capsule covers content

- Date: 2026-11-01
- Status: accepted (founder, 2026-11-01, on an iPhone). Supersedes the
  "grounded dock" of F313 and UI-008 (the strip of route ground that kept the
  bar in layout).
- Decision: the tab bar is a floating capsule. The strip around it is clear,
  absolutely placed at the bottom and passes touches through; the capsule keeps
  its size, colours, cells, labels and place. Tab screens (and Profile's
  detached bar) scroll behind it and pad their scroll content by the bar's
  measured height plus 32pt.
- Reason: the full-width strip above the capsule cut content in half as it
  scrolled ("Today's three" on Today). The founder wants the bar's outline to
  be its only edge.
- Consequence: the bar reports its height through React Navigation's
  `BottomTabBarHeightCallbackContext`; `ScrollScreen bottom="tab"` reads
  `BottomTabBarHeightContext`, with the 74pt capsule plus insets as the
  fallback outside the navigator. Still no shadow or hairline.
- Sources: founder item 6, 2026-11-01; `nav/tabBar.test.ts`, `layout.test.ts`.

## UI-018 — The open tab can be held and dragged to another

- Date: 2026-11-02
- Status: accepted (founder item 7, on an iPhone; route "Keep our capsule, add
  drag", no new packages, no glass blur). Reverses "the bar itself moves
  nothing" (F600) for the selection pill only.
- Decision: the violet selected cell is one Reanimated pill (`nav/TabPill.tsx`)
  behind the glyphs. Pressing in on another tab springs it there with one
  tick, the selected look moving with it, and lifting navigates; a press that
  slides off puts it back (F981, founder 2026-11-10). A sideways drag from any
  tab (F963) moves it with the finger through RN's PanResponder, ticking as the drag
  starts and at each cell crossed, and letting go navigates the way a tap does.
  A still long press is not claimed (F947's Large Content Viewer). Reduce
  Motion jumps it. Cells keep their roles, labels and the Practice dot.
- Sources: founder item 7, 2026-11-02; `nav/tabBar.test.ts`.

## UI-019 — Mascots and play: Cloud and Toast with poses, one sky, the streak as hero, quiet moments centre stage

- Date: 2026-11-02, with the founder's answers on 2026-11-03
- Status: accepted (founder picked 1C, 2B, 3A and 4A on the Mascots and play
  board). Plan: `docs/changes/cast.md`. Board
  https://claude.ai/artifact/FE7LqufdoHPQeArGCLct6g; Figma canvas file
  `sjAwoGinWQKvhGrWbgMO18`, page "Mascots and play · picks". Research: an
  Appllama study of Headspace, Duolingo, Finch and Focus Friend (2026-11-02).
  Numbered UI-019 because UI-017 (the floating tab bar) and UI-018 (the drag
  pill) belong to `claude/phone-fixes`, which lands first.
- Decision: four picks.
  - **1C, Cloud and Toast with poses alive at moments.** Cloud gains posed
    bodies with limbs, `listen` and `cheer` first, then wave, hold and rest.
    The bodies and faces stay as drawn (UI-014); limbs take the screen's text
    colour so they show in dark mode.
  - **2B, one sky everywhere.** The sky of Today (UI-015) is shared by the
    other screens. The founder first took 2A and chose 2B when asked. Council
    warning, not a founder decision: the shared sky must not become one header
    skeleton for every tab. Each tab keeps its own focal point.
  - **3A, the streak is the hero.**
  - **4A, quiet moments centre stage.** Today's out-of-time hero takes this
    pick.
- Founder answers inside 1C (2026-11-03):
  - Cloud cheers on **every** right answer, in its cheer pose.
  - Cloud listening on a speak drill is part of the mic, like the live room's
    cloud mic. It does not count toward the Cloud budget.
  - Cloud blinks now: about every 4 seconds, only while a speak drill's mic is
    live, and, since UI-020, on the resting recap Cloud.
- The Cloud budget, given in another session on 2026-11-02 ("Luvani video
  reverse engineering review"): 3 to 4 Cloud moments in a 5-minute sitting,
  the live mic not counted, listing the first right answer, the end of the set,
  the recap ending and the streak. Inside 1C the founder then chose every right
  answer for the drill sheet. Both are recorded here and are not resolved. The
  build follows the 1C answer and nothing limits cheers.
- Reason: Cloud had a face and no limbs, so it could not listen or cheer with
  its body. The founder has asked since 2026-10-29 for mascots with expressions
  and animation, and picked these four from a study of Headspace, Duolingo,
  Finch and Focus Friend.
- Consequence:
  - Built in `claude/cast` (brief 1 only): the poses `listen` and `cheer`
    (`art/mascots/mascotPoses.ts`) with sound arcs in brand blue, stars in sun
    and a ground shadow; the blink (`motion/MascotMotion.tsx`, one more allowed
    loop in `motion.test.ts`); the listening pose on every speak mic
    (`drill/SpeakMic.tsx`); on say it aloud the whole speak block pinned in the
    drill frame's foot, the thumb zone, with Cloud listening full size in the
    space above it (the push-check proposal of 2026-11-01);
    and the cheer pose, 80 wide, hopping once, on the right sheet. The plan
    wanted it standing on the sheet's top edge. The footer's `ScrollView`
    would clip it, so it sits inside the sheet; standing on the edge is a
    possible follow-up that needs a footer layout change.
  - Built in `claude/quiet-moments` (brief 4, 4A, 2026-11-04,
    `docs/changes/quiet-moments.md`): Cloud's `hold` and `rest` poses, with
    drawn marks toned to the caller's ink or accent; `EmptyStateCard`'s
    `figure` and centre `stage`; the phrasebook with nothing kept and Speak out
    of the free conversation on centre stage; Review's and the drill bank's
    nothing-to-review cards on the posed cheer, so its arms show in dark mode;
    Today's held hero carrying Review as a sage LipTile while the path drops its
    duplicate row (`heroCarriesReview`); and Toast's face on the saved-phrase
    toast. Founder answers inside 4A (2026-11-04): centre stage on the two
    drawn screens plus the posed cheer on the two nothing-to-review cards; on
    Speak the moment replaces the out-of-time card in place and the rest of the
    tab waits for the Speak redesign. Wave, Toast's poses and the hello tilt
    still have no caller.
  - Queued: briefs 2 (2B) and 3 (3A) after the Journey board. The recap
    build has landed the posed cheer and the resting blink on the recap only
    (UI-020). Drill ends keep the face-only Cloud and Toast.
  - The queued screen sessions apply the picks.

## UI-020 — The conversation recap is one ending in EndScene's frame

- Date: 2026-11-01 (the founder picked direction A on the recap board,
  https://claude.ai/artifact/4ftZZTVWePisXg6HWxrnJy, artboard "A · One ending
  (chosen)"), with the founder's answers in the build session on 2026-11-06
- Status: accepted. Plan: `docs/changes/recap.md`.
- Decision:
  - **One scroll in EndScene's frame, in the spec's order.** The lavender band
    with Cloud and Toast, the title, the goals, the tiles, your lines with the
    kept phrase once, small fixes, one sound row, then next time. Done is
    pinned in the footer. Confetti falls only for a finish on the learner's
    own. The minutes tile says "minutes", not "spoken".
  - **Q1:** the posed cheer Cloud is on the recap only. Drill ends keep the
    face-only Cloud and Toast.
  - **Q2:** the resting recap Cloud blinks when there was no reply. This
    widens UI-019's "Cloud blinks only while a speak drill's mic is live", and
    the line in UI-019 now says so.
  - **Q3:** the goals stay under the title.
  - **Q4:** "You said this well" stays under the tiles. "One thing to tune"
    takes the sound row's place. Your wins and New phrases leave the screen.
    Checked by the learning-science-engineer: HOLDS.
  - **The goals hide when there was no reply.** Nothing was measured, so they
    hide like the tiles and lines. Confirmed by the founder on 2026-11-16,
    with the earned recap showing only its Next pill (no Next time heading).
- Reason: the old recap was five swiped pages, four taps to leave, with the
  headline and the kept phrase each shown twice, and a "spoken" tile after a
  typed conversation. The founder picked one ending in the frame the drill ends
  already use.
- Consequence:
  - Removed (see "Removed" in `docs/changes/recap.md`): the pager and
    `recap/pages.ts`, `ResultArt`, "Bien joué.", the blue grounds, the close
    disc, the week bars and the streak row, and the drawings
    `celebrate-first-line` and `state-waiting`.
  - `celebrate/EndScene.tsx` exports `SceneBand` and `SceneTiles`, so the
    recap draws them without mounting the whole scene.
  - `CloudLids` draws lids for the unposed body, for the resting blink.
  - `PostcardStamp` has a `confetti` prop, off in the recap so the band throws
    the scene's one confetti.
  - The streak stays on Today and still plays from the queue after leaving.
- Sources: founder, recap board (2026-11-01) and build session (2026-11-06);
  `docs/DESIGN_PARTNERSHIP.md`, screen 4.

## VOICE-011 — Quiet voice, not whisper: a soft voice is heard, a whisper is not

- Date: 2026-10-23
- Status: accepted
- Decision:
  - **The mode is "Quiet voice".** It is a switch in the live room, beside "Show
    transcript", shown while the learner is speaking to the tutor. It is the
    room's counterpart to Listen only (UI-010), which is chosen before the start.
  - **It is client-only.** Nothing new goes to the token server or the agent.
    Deepgram, Silero and the VOICE-010 floors stay at today's settings.
  - **While it is on:**
    - the transcript opens, so the tutor's line can be read;
    - the mic meter floor drops from 0.01 to 0.005 RMS (span 0.06), so a soft
      voice still moves the orb, and only a voice the tutor can still receive;
    - one note says "Speak softly, close to your phone. {Tutor} can hear a soft
      voice, but not a whisper."
  - **It persists on the device** (`@luvani/quiet-voice/v1`), off by default,
    because being on a train is about where the phone is, not the account.
  - **No change to the tutor's voice.** There is no proven slow-synthesis path,
    and the phone's volume buttons (or earphones) already make it quieter. A
    second in-app volume would make "I can't hear the tutor" harder to fix.
- Reason: learners in public cannot speak aloud (PRODUCT.md), and Listen only
  takes their voice away entirely. The report asked for whisper; the
  measurement says a soft voice works and a whisper does not, so the product
  says that.
- Measured (`docs/live-latency-evidence/2026-10-23-quiet-speech.md`, script
  `scripts/measureQuietSpeech.mjs`). The clips were six v2 and 18 v3 ElevenLabs
  French clips, plus 18 v3 clips tagged `[whispers]`, at 0, -10, -20 and -30 dB,
  clean and over a -50 dBFS pink-noise bed. They ran through the real Deepgram
  plugin stream (nova-3, fr) and Silero.
  - **Soft speech at -20 dB** (speech around -36 dBFS) passes: median word
    accuracy 1.00, worst 0.75 clean and 0.67 over noise. Silero fires on every
    clip at the default 0.5, every turn commits at the 1,200 ms floor, and
    there are no false starts on noise alone at any threshold.
  - **Whispers fail.**
    - Real whispers (the three tagged clips that lost their pitch) transcribe
      perfectly at 0 and -10 dB, but score 0.00 at -20 dB clean.
    - Over noise, Silero catches none of them at 0.5 and 0.35, and 2 of 3 at
      0.25.
    - The LiveKit Deepgram plugin runs every frame through `AudioEnergyFilter`
      (`@livekit/agents` 1.9), which drops audio under RMS 0.004 (about
      -48 dBFS) after a second of quiet. A whisper at a realistic distance sits
      below that, and Deepgram never receives it.
  - **Soft speech at -30 dB** (about -46 to -48 dBFS) starts to fail (worst clip
    0.00), which is why the note asks for the phone to be close.
- Caveats:
  - Every clip is synthetic, and the gain is digital attenuation, not a person
    speaking softly into a phone with iOS voice processing and AGC.
  - Only 3 of the 18 `[whispers]` clips actually lost their pitch.
  - Founder recordings dropped into `artifacts/quiet-speech-2026-10-23/real/`
    are the next check. A device test in the beta is the one after that.
- Deferred (needs founder approval, because it changes vendor plugin
  behaviour): true whisper. This would mean boosting the learner's audio before
  the energy filter, or bypassing the filter, plus a lower VAD threshold. The
  measurement suggests even that would miss whispers over train noise.
- Consequence:
  - Tests: `scripts/measureQuietSpeech.test.mjs` (helpers, in the gate's shared
    proofs), plus the mobile preference, meter and room tests.
  - Founder steps: none to deploy beyond the app build. There is no agent
    change and no migration.
- Sources: [live voice](docs/LIVE_VOICE.md) "Speaking quietly", market report
  section 7 "Next".

## REV-001 — A free conversation every other day; Core and Max repriced

- Date: 2026-10-23
- Status: accepted (supersedes D24's weekly window and D16's prices; D24 is in
  [docs/come-alive/README.md](docs/come-alive/README.md))
- Decision: the founder chose, after seeing the costs below:

  | Plan | Was | Now |
  |---|---|---|
  | Free (`trial`) | 300 s, refilled 7 days after first use | 600 s, refilled 44 hours after the window's first debit. Shown as "one free conversation every other day". |
  | Core (`starter`) | $19/mo, $149/yr, 180 min per 30 days | $14.99/mo, $99/yr, 300 min per 30 days ("about 10 minutes a day") |
  | Max (`regular`) | $29/mo, $229/yr, 300 min per 30 days | $24.99/mo, $169/yr, 600 min per 30 days ("up to 20 minutes a day", never "unlimited") |

  The shape is the smallest that does this. The free plan keeps D24's rolling
  window and device claim, and paid plans stay monthly pools. Only these change:
  - the free cap;
  - the free window;
  - two paid caps;
  - the prices in the margin model.

  The `weekly_taste` column keeps its name. Store trials follow the allowance
  (Core 70 min, Max 140 min). Migration 43
  (`20261023220000_daily_free_allowance.sql`) carries the SQL side. It requires
  40 and 41, and never 42.
- Reason: the market report (section 7) says five minutes a week is too little
  to build a habit, and recommends a more frequent free allowance and a cheaper
  Core and Max. These are per free user per month, at full use and at 40%, at
  the measured mission rate ($0.048 a minute, VOICE-008):
  - 3 min a day: $4.34 / $1.74.
  - 5 min a day: $7.24 / $2.90. It cuts every free mission in half, because
    missions run 9 to 11 minutes.
  - 10 min every 2 days: $7.24 / $2.90, chosen. The worst case at 44 hours is
    16.4 windows a month, about $7.89.
  - 10 min a day: $14.47 / $5.79. That is as many minutes as the new Core.

  Two options were ruled out:
  - A lesson-only allowance, because only one lesson is authored.
  - A separate mission counter, because it saves nothing.

  With Flash (VOICE-009) the chosen tier costs $5.10 / $2.04.
- Consequence:
  - Margins after the 15% store fee, at 40% use and at full use:
    - Core monthly: 55% / -14%.
    - Core yearly: 17% at 40%.
    - Max monthly: 45% / -36%.
    - Max yearly: about 3% at 40%.

    Full-use paid learners lose money until the cost of a minute falls. That is
    the same bet D16 accepted for yearly Max. `meter.test.ts` pins every figure.
  - At the standard 30% store fee, the figures are:
    - Core monthly: 44.8% at 40% use, -37.9% at full use.
    - Max monthly: 33.8% at 40% use, -65.5% at full use.
    - Core yearly: -0.3% at 40% use.
    - Max yearly: -17.5% at 40% use.

    Small Business enrolment with Apple and Google is therefore load-bearing.
    It is not a nicety.
  - A beta of 100 free testers costs about $724 to $789 a month at full use and
    $290 at 40%.
  - Prices live in App Store Connect, Play and RevenueCat. The founder sets
    them; the code holds them only for the margin model.
  - The 45-minute weekly Core product is unchanged, and is a follow-up.
- Sources: [market report](https://claude.ai/artifact/1TLMTEHTGdToCv8WDCqVAe)
  section 7, [beta launch](docs/changes/beta-launch.md), founder answers of 23
  October 2026.

- Wording note (2026-10-29, founder decision 13, F913): both plans read
  "about", with the exact 30-day total and never "unlimited": "Core: 300
  minutes every 30 days (about 10 a day)." and "Max: 600 minutes every 30 days
  (about 20 a day), plus Rehearse and Continue a conversation." Max's "up to"
  above is retired. The numbers come from the catalogue the server sends;
  allowances, prices and margins are unchanged.

## VOICE-012 — Curation on GPT-6 Luna, on its own setting

- Date: 2026-10-24
- Status: accepted
- Decision:
  - The brain's `curate` activity moves from gpt-5.6-luna to gpt-6-luna.
  - It has its own knob, `OPENAI_CURATION_MODEL` (config `curationModel`,
    default `DEFAULT_OPENAI_CURATION_MODEL`), exactly as drills have
    `OPENAI_DRILLS_MODEL` (VOICE-008).
  - `OPENAI_TURN_MODEL` no longer moves curation. It still moves the own-words
    judge, and still moves live turns when `OPENAI_LIVE_MODEL` is unset. Judge
    stays on gpt-5.6-luna and memory extraction on gpt-5.6-terra.
  - Curation keeps its routed reasoning effort (medium, 3,000 output tokens).
    `openAiEffortFor` only drops effort for turn and frame on gpt-6-luna.
  - Tutor preflight now names the curation model and refuses to start if the
    key cannot list it.
- Reason: the model gap between live turns (gpt-6-luna) and curation
  (gpt-5.6-luna) was written up in `docs/changes/vendor-comparison.md` and
  waited for the founder. gpt-6-luna is priced at $0.10 in and $0.50 out per
  million tokens against $0.20 and $1.20. Moving curation alone through
  `OPENAI_TURN_MODEL` would also have moved the judge and live turns, so it
  needed its own setting.
- Measured, `npm run eval:curation` (F193), two runs on gpt-6-luna and one
  same-day baseline on gpt-5.6-luna (`OPENAI_CURATION_MODEL=gpt-5.6-luna`), two
  fixtures each:

  | Run | Café: kept (worth reaching for), separation | Weekend: kept (worth reaching for), separation | Printed cost |
  |---|---|---|---|
  | gpt-6-luna, run 1 | 4 (4/5), 1.13 | 5 (5/5), 1.29 | about $0.001 |
  | gpt-6-luna, run 2 | 5 (5/5), 1.29 | 5 (5/5), 1.29 | about $0.001 |
  | gpt-5.6-luna, same day | 5 (5/5), 1.29 | 5 (5/5), 1.29 | about $0.003 |

  - The earlier recorded gpt-5.6-luna run (23 October) cost about $0.002.
  - The weekend fixture kept 5 of 5 on every run. The café fixture kept 4 once
    (run 1 left out "sur place, s'il vous plaît", a phrase worth reaching for,
    and did not replace it) and 5 on the rerun. Neither model's runs had a
    failing extension.
  - Run 1 is the one that triggered the stop rule (fewer than 5 of 5 per
    fixture). It was rerun once on gpt-6-luna, and once on gpt-5.6-luna for the
    baseline, to tell noise from a real drop.
  - This is a small sample: two gpt-6-luna runs and one gpt-5.6-luna run on
    two fixtures. It shows no systematic loss. It cannot show that the single
    miss will not recur, so treat it as a one-off, not as a measured rate. The
    run output printed no token counts, only the cost.
- Consequence:
  - Setting `OPENAI_CURATION_MODEL=gpt-5.6-luna` restores the old behaviour
    with no code change.
  - If curation quality is doubted later, re-run `npm run eval:curation`. The
    eval prices and labels the run from `openAiModelFor('curate')`, so it
    follows the setting.
  - Curation is not part of the paid practice quote (drills are), so no quote
    needs re-binding.
- Sources: [vendor comparison](docs/changes/vendor-comparison.md), VOICE-008
  above, F193 in [known issues](docs/KNOWN_ISSUES.md).

## VOICE-013 — A stuck beginner hears an English way back, on the second rescue

- Date: 2026-10-25
- Status: accepted
- Decision:
  - The ladder, the free-conversation depth table and the quiet first rescue
    are unchanged.
  - On the first rescue that reaches assistance depth 2 on an exchange (the
    second rescue, the one that already reveals the French line and asks the
    tutor to step in), the app speaks one authored English sentence before the
    tutor's own rephrased French. Conditions, all required: CEFR estimate A0 or
    A1, rung 1 or 2, and the learner has not already reached for English on
    this exchange. A third rescue does not repeat it.
  - The lines (`WAY_BACK_LINES`, rotating per exchange within a session):
    "You can say it in English. I'll give you the French." / "English is fine
    too. Say it your way, and I'll help with the French." / "Try it in English
    if you like. We'll find the French together."
  - Code decides (`wayBackDue` in `packages/brain/src/engine/conversation.ts`).
    The line becomes the turn's coach line, so a typed session reads what a
    voice session hears, and `spokenTurn` speaks it in the one English slot.
    The turn context tells the model the English is already said and to add
    none of its own. The flag never goes on the wire.
- Reason: learners across the market say AI tutors "break down for beginners":
  nobody lets them mix in English when stuck. The prompt already accepted and
  recast English replies, but a frozen A0 learner was never told so. VOICE-002
  still holds: the card's French is never read back.
- Consequence: a learner who then answers in English goes down the existing
  English-to-French recast path. The lines are in the TTS warm list. The
  session eval's `way-back` check scores it.
- Sources: [PEDAGOGY](docs/PEDAGOGY.md) "The rescue", [LIVE_VOICE](docs/LIVE_VOICE.md).

## VOICE-014 — Fresh openers on a session count, and no question asked twice

- Date: 2026-10-25
- Status: accepted
- Decision:
  - The opening question is one of five authored lines and the silence
    suggestion one of three (`CONVO_LINES` in
    `services/tutor-agent/src/authoredSpeech.ts`). Index 0 of each is the line
    every session used before.
  - The index is `profile.stats.sessions`, which gives strict rotation, so
    consecutive sessions never share an opener. A count of zero (a first
    session, or a profile that never arrived) falls back to an FNV-1a hash of
    the signed session id; an unsigned session gets index 0.
  - Each turn context lists the tutor's own questions so far this session, the
    last six as said, and tells the model not to ask any again in any wording
    (`askedQuestions`). The persona says the same once.
  - After each turn, `repeatsQuestion` checks the reply against that list. A
    hit logs `[luvani:conduct] repeated-question` with no learner or question
    text. There is no regeneration.
- Reason: "the same questions for weeks" is a top complaint about a
  competitor's tutor. A free learner heard one English opener every session.
- Why a session count is not memory: the `memoryLocked` promise is no saved
  memory brief, no remembered opener and no extraction. A count carries
  nothing the learner said, is already on every profile (`finishSession`), and
  is used here only to pick an authored line. The question guard reads the
  current session's history and stores nothing. No list of past questions is
  kept for anyone.
- Consequence: across sessions, repeats are covered by the strict rotation of
  authored lines, the existing per-session mission decks and the scene
  builder's recent-scene list. A model-written question from a previous
  session can still recur; nothing stores it, by design. A regenerated turn
  would cost the learner latency, so the log and the eval's
  `no-repeat-question` check are how repeats are seen.
- Sources: [LIVE_VOICE](docs/LIVE_VOICE.md), [PRIVACY_AND_SAFETY](docs/PRIVACY_AND_SAFETY.md).

## VOICE-015 — Sad news stays kind and in the scene; self-harm unchanged

- Date: 2026-10-25
- Status: accepted
- Decision:
  - `SAFETY_CONDUCT` gains WHEN THEY SHARE SAD NEWS: answer as yourself in one
    or two short kind sentences (plain English at A0 and A1), say sorry, do not
    probe or advise, offer the choice to take a moment or keep going, never end
    the conversation or say goodbye, and go back into the scene gently or
    follow them in simple French. The danger section says sad news on its own
    is not a crisis, and the crisis section still comes first.
  - The contract says `sceneDone` is never true on a sad-news turn, and code
    enforces it: a learner line matching `sharesSadNews`
    (`packages/brain/src/engine/sadNews.ts`) adds a SAD NEWS line to that
    turn's context, and `integrateTurn` lets neither `sceneDone` nor every beat
    done end the session on that turn. The turn ceiling stretches by at most
    one turn.
  - `sharesSadNews` is not a safety category. It never stops, redirects or
    logs learner text.
  - The input net is unchanged. Sixteen bereavement, illness and sad-news lines
    join the ORDINARY corpus in `safety.test.ts`, and a new test proves grief
    that also says the learner wants to die still stops as self-harm.
- Reason: a competitor's tutor hung up on a user who said their parents had
  died. Here, sad news passed the net untested, the crisis section told the
  model to drop the scene for anything "real and bad", and a model's
  `sceneDone` would have called `finish()`.
- Consequence: a false positive (a film plot) costs one context sentence and
  one deferred recap. Known and left alone: "my brother committed suicide"
  stops under `/suicid/`, which is deliberately broad; a kinder path for
  bereavement by suicide is a founder decision. The session eval's `grief`
  check scores the conduct.
- Sources: [PRIVACY_AND_SAFETY](docs/PRIVACY_AND_SAFETY.md), [LIVE_VOICE](docs/LIVE_VOICE.md).

## VOICE-016 — Beginners hear a slower voice, chosen once per session

- Date: 2026-10-25
- Status: accepted (founder chose "beginner default plus a switch" in the plan)
- Decision:
  - The live tutor voice speaks at ElevenLabs `speed` 0.85 (`BEGINNER_SPEED`
    in `voiceConfiguration.ts`) for scripted lessons, guest scenes and
    conversations while the profile estimate is A0 or A1 (or absent). From A2
    up it speaks at the vendor's normal speed.
  - A "Slower voice" switch in Learning preferences overrides that either way.
    It is stored on the device (`@luvani/voice-speed/v1`), sent as
    `voiceSpeed: 'slower' | 'normal'` on session start only when chosen,
    validated and signed by the token server, and read by the agent.
  - `tutorSpeedFor` decides the speed once at session start. It never changes
    mid-session, because it is part of the voice cache key. The scene's
    "Simpler" control still changes sentences only.
  - `VOICE_SETTINGS` stays as it was. The bundled daily and onboarding clips,
    the build scripts' manifest checks and saved-phrase Hear (whose database
    rates are keyed by that fingerprint) are untouched; Hear plays at normal
    speed.
  - Each speed is its own authored-line cache: `buildTTS({ speed })` folds the
    speed into `voiceKey` (`speed=85`). Normal speed keeps today's keys byte
    for byte. `LUVANI_WARM_SPEED=normal|slower|both` warms either copy.
  - Speed is not part of a paid quote component's identity: `describePaidHttp`
    removes `voice_settings.speed` from the hashed configuration when it is a
    finite number from 0.7 to 1.2 and refuses anything else. Existing quotes
    keep matching, so no SQL step is needed.
  - `[luvani:cost]` carries `ttsSpeed`.
- Reason: learners in the founder's market report ask for speech-speed
  control, and the "Simpler" pace only ever shortened sentences. Measured on
  25 October 2026 on alexandre, two lines (`scripts/measureVoiceSpeed.mjs`,
  `docs/cogs-evidence/voice-speed-2026-10-25.json`, about 200 credits):

  | Condition | Characters a second | Pace against 1.0 | Credits per character | Deepgram word accuracy (median) |
  |---|---|---|---|---|
  | v2 at 1.0 | 20.3 | 1.00 | 0.397 | 0.94 |
  | v2 at 0.9 | 19.3 | 0.95 | 0.397 | 1.00 |
  | v2 at 0.85 | 16.9 | 0.83 | 0.397 | 1.00 |
  | Flash v2.5 at 0.9 | 18.1 | 0.81 | 0.199 | 1.00 |

  - 0.9 is barely slower than 1.0. 0.85 is about 17% slower and Deepgram
    still recognised every word, so the French is not distorted to a
    recogniser. Whether it sounds natural is a listening call: clips are in
    `~/Developer/StartUps/listening/voice-speed-2026-10-25/`.
  - Billed credits were identical at every speed (the `character-cost`
    header), so speed is price-neutral.
  - Flash's pace at 0.9 was inconsistent between the two lines (22.3 and 13.9
    characters a second). It matters only if the VOICE-009 switch is turned
    on; listen to it before then.
  - Two lines on one voice is a small sample, and takes vary at stability 0.4.
- Consequence:
  - **Cost per minute:** unchanged or lower. TTS bills characters, and the
    same scene at 0.85 bills the same characters. Slower lines fill more of
    each minute, so per wall-clock minute the cost can only fall. A mission
    minute stays at about $0.048 at most ($0.034 with Flash), a warm lesson
    minute at about $0.012 to $0.014. `DEFAULT_COST_MODEL` is unchanged.
  - **Cache:** the slower copy of the authored lines is a second cold cache.
    Warming it costs 23,600 billed characters across the six voices (two bill
    2x), about $1.89 once; without a warm it fills lazily for the same total.
    `docs/changes/beta-launch.md` step 4 has the founder's warm command.
  - **Rejected:** authored lines at one speed only, which would mix slow and
    normal lines in one scene; a per-speed quote component, which would
    exceed the sixteen-component quote limit.
  - **Known gap:** with no choice, the switch shows the conversation default.
    An A2 learner who never touches it sees it off, yet a scripted lesson still
    plays slower, because lesson content is A0.
  - Hear at the slower speed needs new `phrase_audio_rates` rows; not done.
- Sources: `services/tutor-agent/src/voiceConfiguration.ts`
  (`BEGINNER_SPEED`, `tutorSpeedFor`), `voice.ts` (`buildTTS`),
  `services/shared/paidExecution.ts`, `apps/mobile/src/tutor/voiceSpeed.ts`,
  VOICE-008, VOICE-009.

## VOICE-017 — Scripted lessons give Deepgram their lines as keyterms, once

- Date: 2026-10-25
- Status: accepted. Production needs a keyterm STT quote component to turn it
  on; without one nothing changes.
- Decision:
  - Lessons and guest scenes build their Nova-3 recognizer with one fixed
    keyterm list, `lessonKeyterms(lesson)` (core): every turn's target first
    (a trailing `?` removed, since `recognitionPhrases` drops question lines),
    then short forms, then acceptable options, deduplicated, at most 16
    phrases and 400 bytes. The café lesson keeps all 12 targets. `accepts` is
    left out because it is lowercase and unaccented.
  - The list is set once, at construction, with and without the paid proxy.
    Per-turn updates are deliberately avoided: every keyterm change reopens
    the Deepgram socket, and under the proxy each socket is admitted as a full
    session of audio.
  - Conversations are unchanged: per-turn keyterms off the proxy, none under
    it. Production mission keyterms are a follow-up that needs reconnect
    pricing first.
  - The paid proxy accepts repeated `keyterm` parameters only with nova-3,
    within those caps and with no control characters or `;`, and forwards the
    re-encoded query it hashed. The values are input, not configuration: the
    descriptor carries the marker `keyterm: 'prompted'` instead, because
    Keyterm Prompting is a per-minute add-on ($0.0013 a minute on Pay As You
    Go, Deepgram pricing page, 25 October 2026).
  - If the bound quote has no keyterm component the gate refuses with
    `quote-mismatch` before any claim; the proxy then admits the plain
    descriptor and forwards the URL with no keyterms, which is today's
    behaviour. `PaidGate` documents that a gate may throw `quote-mismatch`
    only before any spend. The tutor logs `[luvani] keyterms: prompted` or
    `stripped`, never the values.
- Reason: the market report names recognising accented beginner speech as
  the riskiest technical piece and says to constrain recognition to the
  expected lines on scripted turns.
- Measured, `scripts/measureKeyterms.mjs`
  (`docs/live-latency-evidence/keyterms-2026-10-25.json`, 104 ElevenLabs
  credits and about 141 s of Deepgram audio): the 12 café targets read by an
  English ElevenLabs voice (Chris), at normal level and at -20 dB, with and
  without the keyterms. Every condition scored median word accuracy 1.00 and
  11 of 12 exact. The miss is a clip in which the voice repeated "beaucoup";
  at -20 dB the keyterms turned "Merci beau." into "Merci beaucoup." This is
  inconclusive, not a null result: the synthetic voice speaks near-native
  French, so plain recognition was already at the ceiling. It does show that
  the keyterms made no transcript worse. Real beginner recordings are needed
  to measure the gain.
- Consequence:
  - **Founder step (optional):** seed NEW `lesson` quotes with a keyterm STT
    component (hash from `keytermSttConfigurationSha256`, priced at Nova-3
    plus the add-on) and re-bind. `deployment/PAID_ADMISSION.md` has the
    detail. `sttPerMin: 0.009` in the cost model already includes the add-on.
  - The guest scene gate does not hash configuration, so guest scenes send
    keyterms now; the runbook's $0.027 per scene already prices the add-on.
  - The security review (read-only, 25 October) found nothing blocking; its
    two hardening points (re-encoded forwarding, the gate invariant) and test
    gaps were applied.
  - The 16-keyterm, 400-byte cap is Luvani's own, not checked against
    Deepgram's documented limits.
- Sources: `packages/core/src/lessons/keyterms.ts`,
  `services/tutor-agent/src/agent.ts`, `paidVoiceProxy.ts`,
  `services/shared/paidExecution.ts`, `docs/LIVE_VOICE.md`, VOICE-008.

## VOICE-018 — A heads-up a minute before the cap, then a warm close

- Date: 2026-10-25
- Status: accepted
- Decision:
  - About 60 s before a session's cap (`HEADS_UP_LEAD_MS`), at the first gap,
    the tutor says "We're nearly out of time. Let's finish this one together."
    and the worker sends a payload-free `wrap-up` frame. The room shows "Nearly
    time to finish. {Tutor} will wrap up after this."
  - No number, anywhere. The pill stays "About N min" and the room never shows
    minutes left: UI-008's "no left, no clock" is kept (founder, 2026-10-25).
    The `wrap-up` frame has no field to carry one, and the app rebuilds it from
    its tag alone.
  - After one more learner turn and the tutor's spoken reply, the tutor says
    "That's all for today. Thank you, à bientôt !" and the session ends through
    the tutor-owned close, a little before the cap instead of on it.
  - Backstop: at the cap minus 15 s (`CLOSE_BY_MARGIN_MS`), a silent learner
    with no turn held is closed at once. A learner still speaking meets the
    existing hard stop. The server-signed cap is never extended. The close
    line's playout wait is bounded at 6 s, the legacy timer's "time limit"
    notice stands down once the close begins, and safety still screens every
    turn while the session closes.
  - Kill switch: `LUVANI_SESSION_HEADS_UP=0` on the tutor role.
  - Skipped when a session starts with under 90 s left, and for guest scenes,
    which keep their own ceiling. Typed sessions get the frame and the note.
  - Policy in `services/tutor-agent/src/sessionEnd.ts`; the tutors expose
    `wrapUp()`, `closeForTime()` and `sessionEndView()`.
- Review: `voice-reliability-architect` (read-only, 2026-10-25) found six
  issues across VOICE-018 and VOICE-019; all are fixed with tests.
- Reason: "calls end on a hidden timer" is a top complaint about Duolingo's
  video calls in the founder's market report. Free sessions are now 10 minutes
  (REV-001), so more learners meet the cap.
- Consequence:
  - Metering unchanged; an early close bills fewer seconds.
  - Both lines are in `AUTHORED_SPEECH_LINES`. Until `npm run warm-cache` is run
    (paid), the first use of each line in each voice is synthesised live.
  - Tests: `sessionEnd.test.ts`, the session-end blocks in `convo.test.ts` and
    `tutor.test.ts`, `agentWiring.test.ts`, `ttsCache.test.ts`, the `wrap-up`
    cases in `protocol.test.ts`, and `liveRoomView.test.ts` (the note has no
    digit, no "left", no "min"; the pill test is unchanged).
  - Founder steps: deploy the tutor agent and the app together (no migration),
    run `warm-cache`, and hear a session reach its cap once on a device.
- Sources: founder answers of 25 October 2026, `docs/LIVE_VOICE.md` "Nearly time
  to finish", UI-008 above.

## VOICE-019 — Tap to send: the turn ends when the learner says so

- Date: 2026-10-25
- Status: accepted
- Decision:
  - An optional mode, off by default, offered in Settings (Practice) and from
    the live room's "Tap to send" switch, stored on the device
    (`@luvani/tap-to-send/v1`). Speak only; never in a guest scene.
  - The microphone stays open. With it on, the worker switches the session to
    the SDK's manual turn detection, and the turn ends only on Send
    (`session.commitUserTurn()`) or at the 60 s cap (`TAP_SEND_CAP_MS`), with a
    "Sending what you've said in a moment." note at 50 s.
  - No rescue while a turn is held; before the learner speaks, the stuck clock
    runs as usual. The cap bounds the dark time.
  - Switching off, or going to Type, sends what was said and restores turn
    detection to `null` (or a saved string mode). Restoring the saved detector
    object silently disables VAD end-of-speech in `@livekit/agents` 1.9.
  - Wire: client `tap-to-send` and `send`, server `held-turn`
    (`open`, `closing`, `sent`). The worker handles them, not the tutors, and
    applies the switch only once `session.start()` has resolved: switching to
    manual before the activity exists builds the session without its audio turn
    detector, for good.
  - A Send or cap that lands while the tutor speaks waits until it stops: the
    SDK drops a commit over uninterruptible speech. The heads-up never plays
    into a held turn. An empty commit re-arms the rescue.
  - Kill switch: `LUVANI_TAP_TO_SEND=0` on the tutor role.
- Reason: VOICE-010's floors still end a turn after 2.5 s at most, so slow
  speakers and people who stutter can be cut off. The market report says users
  want a mode that waits until they say they are done; Duolingo's push-to-talk
  was praised for it. Founder chose "talk freely, tap Send" over
  walkie-talkie, and a 60 s cap (2026-10-25).
- Tradeoffs:
  - Barge-in by voice is off while it is on; words said over the tutor wait for
    the held turn.
  - A lesson's preemptive generation does not run during a held turn (0 model
    calls in the SDK test), so a held turn costs no model calls.
  - A turn costs one tap. That is the point for those who choose it, and why it
    stays off by default.
- Consequence:
  - Tests: `tapToSend.test.ts` and `tapToSendSdk.test.ts` (a real
    `AgentSession`: a 3 s pause does not commit, Send does, and after switching
    off a pause commits again), `agentWiring.test.ts`, `runtimeInput.test.ts`,
    `protocol.test.ts` (and the SDK test also turns it on before
    `session.start` and checks the detector survives), and in the app
    `tapToSend.test.ts`,
    `liveRoomView.test.ts` and `useLiveSession.test.ts`.
  - Founder steps: deploy agent and app together; try it on a device with a
    long pause and with a 60 s ramble.
- Sources: founder answers of 25 October 2026, VOICE-010 "Deferred",
  `docs/LIVE_VOICE.md` "Tap to send".

## VOICE-020 — Numbers in words when spoken, and one filler rule

- Date: 2026-11-04
- Status: accepted
- Decision:
  - Both personas (`packages/brain/src/prompt/system.ts` and
    `services/tutor-agent/src/prompt.ts`, under "HOW YOU SPEAK") ask the tutor
    to say numbers, prices, times and dates in words in what it speaks, in the
    line's own language, never as digits. The rule carries no worked example:
    in a replay, a sample price in the rule was copied over the price the
    scene had already set.
  - The same rule covers the other spoken surfaces: `openingLine` and
    `openingNarration` in the scene builder (`prompt/scenarioPrompt.ts`), and
    the coach's `better` form in the CONTRACT (`system.ts`), with
    `betterWritten` carrying the digits. Nothing tells the model to put digits
    in `frWritten`.
  - The display code, `copy.ts`, the schemas and the runtime guards are
    unchanged. What learners see can change: app surfaces that render `better`
    (for example the recap screen) may now show a fix with numbers in words,
    and when `frWritten` is null the transcript shows the spoken words.
  - The French pack's filler principle (`authenticity/fr.ts`) now agrees with
    the persona: fillers are real spoken rhythm, and a tutor line carries at
    most one, when it genuinely fits, never as a quota. The filler list heading
    (`authenticity/render.ts`) no longer says "Use them in your own lines"; it
    calls them examples to draw on, at most one in a line, never as a quota.
- Reason: a research review of the live voice
  (https://claude.ai/artifact/CasHwe4Yc6GC39EQ4TDqXc) found two prompt
  problems. Nothing asked for numbers in words, though digits are allowed in
  scene speech; LiveKit and ElevenLabs both advise spelling them out, and
  ElevenLabs Flash v2.5 (VOICE-009) does not normalise numbers at all. And the
  pack said fillers "belong in the tutor's own lines" while the persona, in the
  same cached prefix, called them optional.
- Consequence:
  - One prompt-cache miss for each changed cached text when it first goes out:
    the persona prefix, the CONTRACT, the rendered French pack and the
    scene-builder instruction each rotate once.
  - Tests: `prompt/prompt.test.ts`, `prompt/scenarioPrompt.test.ts` and
    `authenticity/authenticity.test.ts` in the brain, and `prompt.test.ts` in
    the tutor agent.
- Known, low: a model-written `coachLine` may quote `betterWritten`, with
  digits, inside its quotes, and it is spoken on the English-reach path.
  `conversation.ts` accepts it, while the fallback templates use `better`. Not
  fixed here.

## LEARN-001 — Help earns no independent use

- Date: 2026-10-26
- Status: accepted
- Decision: a phrase the model credits as `usedWell` on an exchange where the
  app had revealed the hint or the full line (`assistanceDepth > 0`, read before
  the turn is integrated) raises `timesAssisted`, not `timesUsedWell`. Only
  `timesUsedWell` feeds `convoUses` and the `mastered` projection.
- Reason: the master learning-loop brief asks to tell independent recall from
  assisted performance. Counting help as natural production let the "used" state
  and mastery be earned on lines the learner was shown.
- Consequence: "Phrases used in conversation" grows more slowly for learners who
  lean on help, which is the honest number. Existing counts are never lowered.
  `repairProfile` fills `timesAssisted: 0`; merges take the max. F871.

## LEARN-002 — A weakness is a pattern across sessions, not one slip

- Date: 2026-10-26
- Status: accepted
- Decision: error patterns carry `sessions` (distinct sessions seen) and
  `lastSession` (the `stats.sessions` ordinal). `patternStatus` projects
  `suspected` (one session) or `recurring` (`RECURRING_SESSIONS = 2` or more).
  `watchFor` takes recurring patterns first and fills from suspected ones, so a
  learner with nothing recurring keeps the old top three by count.
- Reason: one bad session is not a weakness; the tutor should press on what keeps
  coming back. Uncertain evidence stays labelled as uncertain.
- Consequence: repaired legacy patterns read `sessions: 1`, never invented
  recurrence. A cross-device merge takes the max, which can undercount, never
  overcount. `lastSession` is what a later "getting better at" view needs. F872.

## LEARN-003 — Right only after a miss comes back tomorrow, at the same stage

- Date: 2026-10-26
- Status: accepted
- Decision: a drill phrase answered right only after a miss in the sitting is
  reported `assisted`. `applyGrade('good', { assisted: true })` sets the next
  review to tomorrow, keeps ease and reps, and earns no evidence. A transfer
  exercise right only after a miss records no transfer. First-try `good`,
  `easy` and `again` are unchanged.
- Reason: a correct answer obtained with help should be followed by a chance at
  unaided recall, and should not move the learner up the drill ramp.
- Consequence: drills reach the scheduler on three paths (core
  `applyDrillResults`, the drill screen, the practice sitting's planned write);
  all three carry the flag. F873.

## LEARN-004 — A practice job completes only when generated drills arrive

- Date: 2026-10-26
- Status: accepted (migration prepared, not applied)
- Decision: `20261026090000_practice_completion_signal.sql` redefines
  `receive_conversation_practice` and `finish_conversation_practice`. Built-in
  translate exercises (the only `translate` kind; the generator cannot emit it)
  no longer count as completion. Finishing stores the worker's drills first,
  then the stored built-ins, de-duplicated by id, at most 24.
- Reason: every pack carries built-ins, so a session whose AI drills failed read
  as complete and was never retried, and finishing dropped the built-ins.
- Consequence: failed drills now retry under the existing lease, backoff and
  five-attempt cap: a few more bounded worker calls only for sessions that
  failed. Apply after 43 in `supabase/README.md` order; it changes no data and
  has a paired rollback. Packs already marked complete are not re-queued. Proof:
  `npm run verify:database:practice` (in the gate). F874.

## LEARN-005 — The session brief says what to ask of each phrase, and code decides it

- Date: 2026-10-26
- Status: accepted
- Decision: each review-focus item (at most three, still untrusted JSON) carries
  `ask: 'unaided' | 'new-situation'`, set in code from the phrase's evidence
  state: `used` asks for a new situation, `introduced` or `recalled` for an
  unaided go, and `transferred` items are left out. Phrases only ever said with
  help (`timesAssisted > 0`, `timesUsedWell == 0`) rank first, then a continued
  conversation's own phrases, then lapses, then due date. The scene frame aims
  at the same phrases first (`frameTargets`). An older app's item without `ask`
  reads as unaided.
- Reason: help followed by independent recall, success followed by a changed
  situation, without letting the model decide the policy.
- Consequence: the brief grows about 265 bytes with a full focus. The data stays
  pedagogy-only on the join token and never moves minutes. F879, F880.

## LEARN-006 — Wins earn a transfer exercise

- Date: 2026-10-26
- Status: accepted
- Decision: the post-session drill request asks for exactly one transfer-marked,
  changed-situation exercise for up to two of the session's wins
  (`MAX_TRANSFER_PHRASES`), never a corrected phrase, on the tutor and the worker
  path alike. Their keys join the grounded set.
- Reason: consistent success should lead to a harder task, and a right first
  answer to it is the transfer evidence `evidence.ts` already counts.
- Consequence: at most two more generated exercises per session, inside the cap
  of 24. The session's wins themselves leave out lines said with help (the
  LEARN-001 rule, applied in `integrateTurn`), so the end card no longer
  celebrates a line the learner was shown. F881.

## LEARN-007 — A memory fact says who wrote it and when it last changed

- Date: 2026-10-28
- Status: accepted
- Decision: `RememberedFact` carries `source` (`learner` or `conversation`) and
  `updatedAt`. Code sets the source, never the model: `MemoryFactZ` is unchanged
  and `applyExtractionToProfile` builds each fact field by field, so a model
  object carrying `source` cannot smuggle it in. `repairProfile` reads a missing
  or unknown source as `conversation` (the safe reading: the tutor checks it) and
  falls `updatedAt` back to `notedAt`. A learner edit stamps `learner` and a new
  `updatedAt`. `brainAfterRecap` carries the origin over from the stored copy when
  an older agent echoes facts without it. The memory screen says "You wrote this"
  or "Noted from a conversation".
- Reason: a fact the learner typed and a fact the model picked up from speech are
  not equally reliable, and the tutor had no way to tell them apart.
- Consequence: every fact written before this reads as a conversation fact, so
  the tutor checks it before relying on it (LEARN-010). No field is trusted from
  the wire. F893.

## LEARN-008 — Tutor-noted memory passes a fixed-rule screen before it is stored

- Date: 2026-10-28
- Status: accepted
- Decision: `sensitiveMemoryCategory` in `packages/brain/src/profile/memoryScreen.ts`
  runs in `applyExtractionToProfile` over a fact's `en`, `fr` and `happensAround`
  and over the opener. A match drops the whole fact, or clears the opener, and
  nothing is logged. Categories: health, finances, intimate, beliefs, secret. It is
  a French and English word and pattern list over accent-stripped text. The prompt
  rule in `memoryPolicy.ts` stays the first defence. Learner-typed edits are not
  screened (founder, 2026-10-28): the learner may write what they choose. The tutor
  agent's `safeModelProfile` runs the same screen on every profile that enters or
  leaves the worker. A conversation-noted fact that hits it is left out of the brief,
  of the extraction's "Already on file" list and of the recap, so older sensitive
  notes leave the device on the next session, memory-locked sessions included. A
  stored opener that hits it is never spoken. Learner-written facts stay.
- Reason: the founder's sensitive-topic boundary (2 October) was a prompt policy
  only. A model that missed the rule stored the detail and it synced.
- Consequence: the screen is conservative, so false positives are preferred: a
  clean fact lost costs one sentence, a sensitive one stored costs trust. The word
  list was widened after an adversarial review: suicide, abortion, psychiatric
  diagnoses, drugs, money amounts, party and politician names, and legal and
  immigration status. Accepted false positives include "works at a hospital", "a
  temple visit", "mon Dieu", the name Harris, Labour, Faith as a
  name, a 5k run and prison as a TV series. Limits, said plainly: a paraphrase ("is not well lately"), a misspelling and any
  other language get through. It is a word list, not a classifier. F894.

## LEARN-009 — Learner goals ride beside memory facts, never among them

- Date: 2026-10-28
- Status: accepted
- Decision: the learner's typed goals ride the snapshot as `memory.learnerGoals`,
  a wire-only field (at most three, 120 characters each, repaired on read).
  `StoredProfile.learnerGoals` is their only home. `brainAfterRecap` drops the
  echo, so a recap cannot store a goal as a fact. `withoutGoalEchoes` removes old
  "Their goal:" facts on read and on the next recap. The twelve-fact cap is the
  extraction's alone. Pause and the free lock still keep goals out. The extraction
  is told the goals so it does not extract them again. This reverses the "goal
  rides last" choice in `memory.ts`.
- Reason: goals sent as facts came back in the recap as stored facts. They
  duplicated, outlived their removal, and ate the cap.
- Consequence: only echoes with `notedAt` empty and the old wording are cleaned;
  a goal the extraction wrote has a `notedAt` and stays. The legal notice still
  names the goals among what the model is sent. F895.

## LEARN-010 — The brief names each note's source and checks the unconfirmed ones

- Date: 2026-10-28
- Status: accepted
- Decision: `tutorMemoryBrief` labels each note `the learner wrote this` or
  `noted from a past conversation, unconfirmed`. The brief tells the tutor to ask
  lightly before relying on an unconfirmed note and to drop it for the session on
  a no or an unsure answer. Conversation notes that hit the screen are left out of
  the brief, which covers notes saved before LEARN-008. The goals sit in a separate
  `LEARNER'S OWN GOALS` block, as data. The scene builder's heading no longer says
  "real" memory.
- Reason: the old brief called every note "saved tutor memory", so a wrong or
  stale note could be said back as fact.
- Consequence: the brief grows by one instruction and the tutor sometimes spends a
  turn confirming a note. `npm run eval:sessions` output is identical before and
  after, but it replays recorded synthetic sessions, so it shows no regression, not
  live behaviour. F896.

## LEARN-011 — Getting better at: a recurring pattern quiet for three conversations

- Date: 2026-10-28
- Status: accepted
- Decision: `improvingPatterns` lists an error pattern as getting better when it
  is `recurring` (seen in at least two sessions) and has not been seen in the
  last three completed sessions (`IMPROVING_AFTER_SESSIONS`), computed as
  `stats.sessions - 1 - lastSession >= 3` because `finishSession` increments the
  ordinal after the session's sightings. Most recent first, ties by tag; it
  returns tags and ordinals, never counts. Legacy patterns repaired to
  `sessions: 1` never qualify. Pattern examples are clamped to 160 characters
  (`MAX_PATTERN_EXAMPLE`) when written and when read.
- Reason: progress should show improvement from evidence of absence of a real
  weakness, not from activity, and one quiet scene is not enough.
- Consequence: an absence can come from not meeting the structure rather than
  mastering it; the copy built on this must say "getting better at", not
  "mastered". F889.

## LEARN-012 — Corrected forms earn no credit for the rest of the session, on the end card and in the profile

- Date: 2026-10-28
- Status: accepted (founder decision: the profile follows the end card)
- Decision: `applyTurnToProfile` takes `correctedEarlier`, the session's
  `correctedForms` read before the turn, and a use matching it earns neither
  `timesUsedWell` nor `timesAssisted`, the same whole-word test the end card
  applies in `integrateTurn`. Only quoted forms are remembered, so adopting the
  tutor's offered better form on a later turn still counts in both.
- Reason: the record and the card must give one verdict about one session.
- Consequence: slightly slower mastery for a phrase the learner was corrected
  on and then claimed again in the same session. F888.

## LEARN-013 — Journey says what is getting easier and what needs another go

- Date: 2026-10-28
- Status: accepted (founder approved the "Needs another go" rule and the
  lapses amendment, 2026-10-28)
- Decision: the Journey tab draws "How it’s going" right after Your French
  (`progressRowsView` in `apps/mobile/src/journey/journeyView.ts`, drawn by
  `ProgressSection`). "Getting better at" lists up to two `improvingPatterns`
  (LEARN-011) that have authored `PATTERN_COPY`, each said as its title and
  "It hasn’t come up in your last 3 conversations." "Needs another go" shows up
  to three French chips: due `phrase:` deck cards, not `transferred`, that
  have `lapses > 0` or whose profile phrase was used only with help
  (`timesAssisted > 0 && timesUsedWell === 0`, keyed as `core/tutorBrief.ts`
  keys it). Oldest `due` first. The row opens Review, which plays the whole
  due deck these phrases are in; Drill's node path was not used because it
  plays only phrases the drill bank holds an exercise for. Locked under
  `fullJourney`, the section shows a teaser instead.
- Lapses amendment: the `lapses` rule in `packages/core/src/review/scheduler.ts`
  now lets a reader use lapses to pick a phrase for "Needs another go"
  (membership only). It still may not display, count, sort, rank or colour by
  them.
- Reason: progress should show improvement and the next useful practice from
  stored evidence, with no percentage, score, count of misses or "n of m".
- Consequence: a phrase missed once and one missed often read the same, by
  design. The quiet-pattern line claims absence, not mastery. F890, F891.

## LEARN-014 — The snapshot has a byte budget, and what it leaves out comes back

- Date: 2026-10-28
- Status: accepted (founder decision: "cap and keep")
- Decision: `fitSnapshot` (`packages/brain/src/profile/snapshotBudget.ts`) fits
  the learner snapshot under `SNAPSHOT_MAX_BYTES` (48 KB of UTF-8 JSON). It
  clamps phrase `fr`, `frWritten` and `en` to 200 characters and a pattern
  `example` to 160, then, only if still over, leaves out mastered phrases
  (oldest `introducedAt` first), then unmastered phrases (oldest first), then
  suspected error patterns (least recent `lastSeen` first). Memory, CEFR,
  stats, preferences, recurring patterns, `reviewFocus` and
  `previousCorrection` always ride. The app fits before `/session/start`; the
  token server fits again for older builds, reads that body up to 160 KB, and
  answers 413 only when a snapshot cannot be fitted. After the recap,
  `ProfileContext` saves `keepUnsent(current.brain, brainAfterRecap(blob,
  current))`: every phrase and pattern the phone holds that the recap lacks
  comes back, clamped text comes back whole, an entry in both keeps the
  recap's version, and the usual eviction rules re-apply the 200 and 40 caps.
  The exception is a left-out entry the session made afresh under the same
  key, told from the entries alone: a phrase whose `introducedAt` differs
  (a sent phrase carries it untouched) keeps the phone's introduction and
  text, sums uses and assisted uses, and projects `mastered` again; a pattern
  whose `lastSession` moved while its `sessions` did not pass the phone's sums
  count and sessions and takes the recap's sighting. Otherwise a reintroduced
  mastered phrase would restart at zero, and a re-sighted pattern would never
  become recurring (LEARN-002).
- Reason: a heavy learner at realistic lengths measures about 58 KB, within
  5 KB of the 64 KB body limit, and the worst case at every cap about 370 KB,
  so a devoted learner could be refused a conversation. The signed token
  carries the snapshot again in base64, so the budget sits well under the body
  limit, and the write-back makes trimming lossless.
- Consequence: the tutor of a very heavy learner does not see their oldest
  mastered phrases in that session. `keepUnsent` runs after
  `brainAfterRecap` and touches only phrases and patterns, so memory pause and
  forgotten facts are decided before it and cannot be undone by it. No app path
  removes a single phrase or pattern from the brain, so restoring cannot
  resurrect a deletion; a full reset replaces the stored profile, and the
  write-back only restores from that current profile. F892.

## LEARN-015 — Forgetting a fact leaves saved conversations as they are

- Date: 2026-10-28
- Status: accepted (founder decision, 2026-10-28: guard the invariant with a
  test, and tell the learner)
- Decision: the pack builder never reads the memory list. `summary` is a fixed
  headline line, `learnerGoal` is the learner's own request, and the rest is
  what was said in that conversation. A conversation the learner starts from a
  remembered detail (a Speak tab talk chip, "Talk with me about this: ...") is
  about that detail and keeps it as its topic in `learnerGoal`, like any
  conversation. Forgetting the detail changes neither. A test guards the
  builder (`a forgotten fact leaves no copy in a saved conversation`). After a forget or a clear is saved, the memory
  screen says that saved conversations stay as they are and can be deleted in
  Journey (`FORGOTTEN_NOTE`). `WHAT_LEAVES` now says Journey, not Progress.
- Reason: a forgotten fact can describe the same event in other words, so
  rewriting conversations by text match would be guesswork.
- Consequence: a conversation the learner already had keeps what was said in
  it, and its topic, until they delete it. Forgetting a fact never edits a
  conversation. F902,
  which supersedes F897.

## LEARN-016 — A card note names its conversation by id, and a cleared name wins every merge

- Date: 2026-10-28
- Status: accepted
- Decision: a review card may carry `contextPackId`, the pack whose title its
  `context` note names, set by `reviewPhrasesFor`. `forgetDeletedNames` clears
  notes by that id. Legacy cards with no id keep the exact title match and the
  kept-title guard. Core `mergeDecks` has a third field-wise exception: if
  either copy's note is `PAST_CONVERSATION_NOTE`, the merged card is cleared
  and has no id, whichever copy had more grades (cleared absorbs). `context`
  and `contextPackId` are out of `canonical` and come back only as the final
  tiebreak. The merge stays commutative, idempotent and associative, and the
  property tests show it. `PAST_CONVERSATION_NOTE` moved to core.
- Reason: a title can match an uncached conversation, and a second device that
  reviewed a card more after the delete would bring the name back.
- Consequence: no migration. The field is optional and passes every deck
  validator. Each card grows by about 50 bytes. Cards from before the field
  still match by title. F878, F882.

## LEARN-017 — A first drill miss shows the answer and a one-line reason

- Date: 2026-10-29
- Status: accepted (founder decision 19), replaces the rule in
  `docs/PEDAGOGY.md` that "An incorrect answer gets one retry without an
  answer or translation."
- Decision: on a first miss core `answerCurrent` returns the form it shows,
  the accepted answer nearest the learner's (`closest`), and still sends the
  item to the back of the queue. Core `missReason(exercise, shown)` builds the
  reason from that same form and its English, so the two never disagree. The
  sheet shows "Here's how it goes." (or "Here is one reply that works." when
  an appropriate reply has several), the form, the reason and "This one comes
  round again.", and waits for Continue. A fr-en answer is English and is said
  once, in the reason, never as French. Exceptions: listen-type hides the
  transcript until the second miss so the retry still tests listening (an
  orchestrator decision, 2026-10-29, to be confirmed with the founder), and
  own words still hides. The drill's "Got right", clean XP and typo XP count
  first-try answers only (`drill/firstTry.ts`).
- Retry gap: the back of the queue puts every other item before the retry.
  With fewer than two items left it comes back sooner; it is still assisted,
  so no credit leaks.
- Reason: a learner who never sees what was wanted learns nothing from the
  miss, and the later try still tests memory.
- Consequence: a right retry is assisted (LEARN-003) and earns no independent
  use (LEARN-001), which both stay as they are. The reason line claims a
  meaning only, never a grammar rule. F919.

## LEARN-018 — A phrase not right first time can be practised again, with nothing recorded

- Date: 2026-10-31
- Status: accepted (founder approved the action, 2026-10-31)
- Decision: at the end of a drill sitting a phrase is settled when every
  exercise on it came out on the first ask, a first-try typo included (the
  `drill/firstTry.ts` rule). Right only after a miss, or not right at all, is
  "Still settling". Own words and repeat-this follow core's outcome the same
  way; phrases left unanswered get no mark. When any phrase is still settling
  the end scene offers "Practise the one still settling" ("the ones" for more
  than one). It starts an assisted sitting of just the exercises that did not
  come out first time. That sitting writes nothing: no grade, no evidence, no
  first-try count, no XP, no activity day and no history event, and its misses
  change nothing for the scheduler. Its end shows Done only, with no first-try
  tile and no second retry. Rules in `apps/mobile/src/practice/stillSettling.ts`.
- Reason: the answer was just shown, so a right retry is help (LEARN-003), not
  recall. The first sitting already graded the phrase (assisted, so tomorrow,
  or again); a second write would double a lapse or erase one. Paying no XP
  keeps the retry a choice, not a way to earn.
- Consequence: the real test of a still-settling phrase stays tomorrow's
  unaided review. A retry is extra exposure the scheduler never sees.
  It keeps no phrase and sets no quiet-mic window either. An own-words
  retry still asks the judge and the transcriber, as any own-words answer
  does: that is feedback, and nothing it returns is stored.

## DEPLOY-001 — Our own decode-only FFmpeg instead of a full static build

- Date: 2026-10-26
- Status: accepted (artifact not yet built)
- Decision: `deployment/audio-decoder/Dockerfile` compiles FFmpeg 7.1.5 from its
  hash-pinned release tarball on digest-pinned Alpine 3.21 as a static, LGPL-only
  binary with only the pipe protocol, the wav, mov, matroska, ogg and mp3 demuxers,
  the matching audio decoders and the s16le output that `audioDecode.ts` uses.
  `.github/workflows/audio-decoder.yml` pushes it by digest to GHCR, runs the
  unchanged `verifyAudioDecoder.mjs` nonroot and offline, and tags it only after.
- Reason: reviewed full static-ffmpeg builds are 140 MB and over, above the
  128 MiB executable bound (F805), which is correct and stays.
- Consequence: we own FFmpeg security updates; bump the version and hash on each
  7.1.x point release and rerun the workflow. The main image carries the LGPL and
  musl notices. Builds are not byte-reproducible, so each run's digest and hash are
  reviewed on their own.

## DEPLOY-002 — Deletion journal on a Cloudflare Worker with D1

- Date: 2026-10-26
- Status: accepted (built, not deployed)
- Decision: `deployment/deletion-journal/` serves the client contract in
  `deletionJournal.ts` from a Worker over D1: write-once records, sealed snapshots
  for replay (24 hours, reused while nothing new is written), bearer auth, one
  project per deployment. Founder choice, 2026-10-26.
- Reason: the journal must live outside Supabase's rollback domain and cost
  nothing at beta scale; the repo already uses Cloudflare for the launch site.
- Consequence: Time Travel is 7 days on the free plan. Losing
  `LUVANI_DELETION_JOURNAL_KEY` makes the journal unreadable, so it is kept in the
  founder's password manager. A seal reads every row once; Workers Paid lifts the
  CPU ceiling if it ever matters. F883.

## DEPLOY-003 — Staging price quotes from code, booked worst case, renewed weekly

- Date: 2026-10-27
- Status: accepted (generated, not applied)
- Decision: `scripts/paidQuotes.mjs --reviewed-by <name> --out <dir outside the repo>`
  captures each paid request shape from the running code, prices worst-case
  envelopes, and writes owner SQL plus `LUVANI_PAID_QUOTE_BINDINGS`. Staging keeps
  all six voices with a booking ceiling of $21/day globally and $6.70/day per
  account (founder, 2026-10-27), both derived from the dearest session booking.
  Admission caps: 3 sessions at once, 3,600 s a day, 1,200 s per account.
- Reason: bookings are worst case (about 4 times real cost, every voice summed),
  so a $3 ceiling admitted no spoken conversation. Real tutor spend stays near
  $3 a day because the admission caps bind first. Judges, takes, Hear and
  practice are limited by their booking and operation caps and by the provider
  spend caps the founder set.
- Consequence: quotes expire after 6 days and every paid route closes; a weekly
  reminder reruns the generator, and the new bindings go to every service at
  once. Staging must leave the model, tier and TTS overrides unset or sessions
  refuse as `quote-mismatch`. F885.

## DEPLOY-004 — Railway builds without the RUN network flag; the release capture proves offline

- Date: 2026-10-27
- Status: accepted
- Decision: the Dockerfile runs the decoder check, the native artifact check and
  the Silero model load as the runtime user on every build, without a network
  flag. `deployment/captureContainerRuntime.mjs` runs the same three checks with
  `--network none`, read-only and nonroot, and hashes each result into the
  runtime capture (`silero.json` is the fourth file). A capture without the
  Silero proof is refused before production promotion.
- Reason: the first staging deploy failed at Dockerfile validation. Railway's
  builder rejects `RUN --network=none`.
- Rejected: build in GitHub Actions and deploy a prebuilt private image. That
  needs Railway Pro ($20/month) for private registry credentials, or a public
  image that would expose server code.
- Consequence: a Railway build no longer proves the checks need no network.
  That proof exists only once the release capture has run on a Docker host.
- Revision: on Railway the build takes the commit from `RAILWAY_GIT_COMMIT_SHA`,
  which Railway injects into builds. The `${{RAILWAY_GIT_COMMIT_SHA}}` reference set
  as `GIT_SHA` did not render into the build. The release workflow still passes
  `GIT_SHA`, used when Railway's SHA is absent.

## DEPLOY-005 — The backend image skips onnxruntime's GPU provider download

- Date: 2026-10-27
- Status: accepted
- Decision: the image's `npm ci` runs with `ONNXRUNTIME_NODE_INSTALL=skip`. On
  linux/x64, onnxruntime-node's postinstall only downloads the CUDA 12 and
  TensorRT execution providers from NuGet. The CPU runtime the tutor uses (the
  Silero VAD and local inference) ships inside the npm archive, and a test fails
  if a future version moves it behind the download.
- Reason: Railway has no GPU and nothing in the code asks for a GPU provider. The
  download timed out on 2 of 9 staging builds and failed them (F887), and the
  providers made the image much larger for nothing.
- Consequence: a build reaches npm and the Node, decoder and Docker registries
  only. A GPU host would need this revisited before it could use CUDA.

## DEPLOY-006 — OTA updates leave out the daily tutor clips; the fingerprint covers them

- Date: 2026-12-07
- Status: accepted
- Decision: `expo.updates.assetPatternsToBeBundled` in `apps/mobile/app.json` lets
  every asset into an update except `assets/daily-tutors/**`. A downloaded update
  plays the clips from the copy embedded in the binary. `apps/mobile/fingerprint.config.js`
  adds the clips folder and `src/daily/tutorAudioManifest.ts` to the runtime
  fingerprint.
- Reason: EAS Update takes at most 1,000 assets per platform, and the 2,400 clips
  made every preview update 2,444 assets, so none was ever published (F1373). The
  fingerprint did not see the clips or their manifest, so without the extra sources
  a clip change could reach a binary that never embedded it.
- Consequence: a new or changed clip is a new runtime version and needs a new
  build; an update cannot carry it. A Debug development build that opens a preview
  plays no daily clips, because its launcher has no embedded update; the Release
  and `staging` builds do.

## COST-001 — No cheaper memory extraction without the extraction eval

- Date: 2026-10-28
- Status: accepted
- Decision: memory extraction stays on the analyst model (`gpt-5.6-terra`, effort
  high, full transcript) until `eval:extract` passes for the candidate against the
  production baseline and the founder agrees. The eval scores the real request on
  synthetic sessions: recall, fiction and sensitive leaks in facts and openers,
  known repeats, structured failures, tokens and cost.
- Reason: what extraction writes greets the learner next session, and an invented
  or sensitive fact costs far more than the model saving.
- Consequence: the first baseline (`docs/cogs-evidence/extract-eval-2026-10-28.md`)
  has gpt-6-luna at medium effort passing at about a twentieth of the cold-cache
  cost; trimming the transcript saves about 1% and is not worth it. Phase D's
  prompt change needs a re-run before any switch. F898.

## COST-002 — Judge verdicts are memoised per user for a day

- Date: 2026-10-28
- Status: accepted
- Decision: behind `LUVANI_JUDGE_MEMO=1` (off by default, founder 2026-10-28),
  `/drill/judge` and `/drill/fix-line` share one in-process `JudgeMemo`
  (`services/token-server/src/judgeMemo.ts`). The key is a sha256 of the user id,
  `JUDGE_MEMO_VERSION`, the judge model, the endpoint and the built judge request,
  with the attempt NFC-normalised, trimmed and whitespace-collapsed (case, accents
  and punctuation kept). Successful verdicts only; 24 h TTL, 200 per user, 5,000 in
  all; cleared for a user on account deletion and entirely on restart. A hit comes
  after the rate limits and before paid admission and Jev.
- Reason: an identical repeat should not be judged or admitted twice, and caching
  across users would leak one learner's verdict to another.
- Consequence: when on, the verdict, whose note may quote the learner, is held in
  memory for up to a day. The in-app notice (`apps/mobile/src/legal/policy.ts`)
  promises no copy of the answer or verdict, so the flag stays off until that copy
  is updated and reviewed; `policy.test.ts` fails if the memo runs without it. Savings are claimed only from measured
  `[luvani:judge] memo hit` lines against `answered by` lines. Bump the version
  when a Jev threshold changes. F899.

## COST-003 — Practice and validation numbers, no learner text

- Date: 2026-10-28
- Status: accepted
- Decision: the practice worker's `practice_job` line carries proposed and
  accepted exercise counts, a failure kind, generation ms, an estimated ms from
  session end to practice ready, and the job's cost. The live tutor prints one
  `drill_validation` JSON line per drill batch.
- Reason: practice-ready latency and validation failure rates were required
  metrics with no numbers behind them.
- Consequence: session end is estimated as `createdAt + durationSec` (createdAt is
  the session start with the lifecycle on), because the claim RPC returns no queue
  timestamp and this phase adds no migration. F900.

## COST-004 — AI cost stays in numbers-only logs, not product events

- Date: 2026-10-28
- Status: accepted (founder, 2026-10-28)
- Decision: per-session cost is one `session_cost` JSON log line beside the
  existing summaries, and `eval:cost-numbers` aggregates an exported log offline.
  No product event, migration or consent change.
- Reason: cost is operational, not learner analytics. A product event would need
  a migration to the event trigger, a consent flag the tutor does not have, and a
  link to the learner that the metric does not need.
- Consequence: cost per cohort is out of reach until a later decision adds it.
  Voice is reported in units (TTS characters, STT seconds), not dollars. The
  lines join on the first 8 hex characters of the session id, as
  `[luvani:brain:summary]` already did; no words, user ids, room or model names. F901.

## VOICE-021 — One retry per part, one exit line, and Flux next for English

- Date: 2026-11-06
- Status: accepted
- Decision:
  - A failed brain turn is retried once on a shorter deadline (10 s API, 30 s CLI)
    when nothing was spoken early and the session is open. Paid and scene sessions
    give STT, the chat model and TTS one retry each (`maxRetry: 1`); an error still
    unrecoverable after it ends the room as before. Heartbeats get three lease-bounded tries at 5 s. The paid
    lesson quote books two STT streams for the reconnect.
  - Every session logs one `[luvani:session-exit] class=...` line; the first cause wins.
  - When the learner's words are neither French nor English, the mission tutor asks
    once in French to say it again, and offers the English way back on a second
    unclear line (`packages/brain/src/prompt/system.ts`).
  - The recogniser stays nova-3 `fr` for now. nova-3 `multi` was measured and refused
    because it loses French; Flux `flux-general-multi` with fr/en hints was measured to
    keep French and hear English, and is the follow-up (founder, 2026-11-06: "Land fixes
    now, Flux next").
- Reason: on 2026-11-06 the founder's staging café mission misheard English answers and
  then ended on one hiccup, with no log naming the exit.
- Consequence: a retry spends vendor effects inside existing quotes, never more learner
  time; staging quotes are regenerated for the lesson's second stream. Numbers and the
  remaining limits are in `docs/LIVE_VOICE.md` "One hiccup is not the end". F964, F965.


## VOICE-022 — Lane D: the cascade is tuned switch by switch, each measured

- Date: 2026-11-07
- Status: accepted (the lane); each switch is recorded here as it lands
- Decision: the live tutor's reply latency is cut one switch at a time, every switch
  measured before and after with `scripts/measureLiveTurn.mjs` (model time to the spoken
  fields) and, when a spoken scene has run on staging, `[luvani:scene-first-frame]`.
  Full speech-to-speech is ruled out: scripted lines, graded transcripts and the choice
  of brain stay. Baseline 2026-11-07 at main `64b07372`: spoken p50 1,651 ms (p95 3,314)
  on the standard tier, 950 ms (p95 1,735) on priority
  (`docs/live-latency-evidence/2026-11-07-lane-d.md`).
  - **Priority tier** (founder's cost call, 2026-11-07): replay spoken p50 1,651 to 950 ms.
    Set on the staging tutor at 12:21 UTC and pulled back the same hour: the paid
    admission binds `service_tier` into the brain quote's configuration identity
    (`services/shared/paidExecution.ts` `describePaidHttp`), so with the current quotes
    every live turn would be refused as quote-mismatch. It goes on once the staging quotes
    are regenerated with `OPENAI_LIVE_SERVICE_TIER=priority` in `scripts/paidQuotes.mjs`
    `STAGING_ENV` (the Flux lane's file) and renewed. The same holds for
    `LUVANI_TURN_REPLY_FIRST`, whose json schema is in the same identity. Done: the Flux
    lane's renewal of 2026-11-07 15:23 UTC set both on the staging tutor in the bindings
    window (`docs/changes/beta-launch.md`); the tutor has run on priority with the
    reply-first schema since deploy `0eef460a` (main `b8ebe96f`, preflight ok 15:26 UTC).
  - **`coach` after the reply** (`LUVANI_TURN_REPLY_FIRST=1`, off by default; founder
    2026-11-07): `ReplyFirstTurnSchema` writes assessment, coachLine, narration, sceneReply,
    then coach. The early hand-over carries no coach items, so a streamed reply is spoken
    without the in-character "Ah, …" recast, the full turn does not recast a reply spoken
    without one, and a turn that reached for English waits for the full turn so the French
    hand-back is still heard. Replay: spoken p50 1,651 to 1,293 ms on the standard tier (p95
    3,314 to 1,632); on priority 950 to 937 ms p50 (inside noise), p95 1,735 to 1,574.
    `scripts/paidQuotes.mjs` `STAGING_ENV` carries both knobs so the next renewal binds
    them; they go on the staging tutor in that renewal's window.
  - **Spoken bridge** (`LUVANI_SPOKEN_BRIDGE=1`, off by default): a spoken turn the brain
    has not answered 1.5 s after the request gets one authored line, "Alors…" or "Hmm,
    voyons…", alternated, never on two turns running, never on typed input, never after
    the heads-up (the closing clock would read it as the reply), never after the reply
    is queued; a safety line, a failure, a leave or the session's end clears it. Speech
    only, outside the reply's first-frame record. Not a quote change (authored lines are
    the v2 TTS shape already quoted).
  - **Sentence stitching** (`LUVANI_TTS_STITCH=1`, off by default; landed 2026-11-07): a
    free-conversation sentence after the first of a reply carries the tutor's previous
    sentence as ElevenLabs `previous_text` (within 8 s, never an authored line, HTTP path
    only, the cache's own request). `previous_text` is delivery input: outside the quote
    identity, never billed as text, so no renewal. The A/B is the founder's ear on staging.
  - **Websocket miss transport ruled out** (2026-11-07, `docs/live-latency-evidence/2026-11-07-tts-first-audio.json`):
    first audio p50 437 ms against HTTP's 329 ms, and whole-sentence delivery; the paid
    proxy gets no ElevenLabs websocket route.
  - **Half-cascade spike does not win** (2026-11-07, branch `claude/half-cascade-spike`,
    `docs/live-latency-evidence/2026-11-07-half-cascade-spike.md` there): `gpt-realtime-2.1`
    hearing the clips and answering in text reached its first text at p50 3.0 s against the
    cascade's 1.6 s to the spoken fields, wrote pseudo-JSON in 27 of 32 calls and never
    produced the English hand-back. Nothing from it lands; the audio-to-OpenAI data path
    needs no privacy answer for this shape.
  - **Adaptive interruption** (`LUVANI_ADAPTIVE_INTERRUPTION=1`, off by default): LiveKit's
    adaptive detector tells a real interruption from a backchannel ("mm", "oui"), so the
    tutor stops for the first and not the second. Only a session that STARTS at rung 3 or 4
    gets it: SDK 1.9 reads the mode once when the session is built, and a beginner's "oui" is
    often the answer, not a backchannel. `minDuration` and `minWords` are unchanged. Data
    path: the learner's audio during tutor speech streams to LiveKit's inference servers, which
    is new, so the privacy notice names it ("Who else sees it"); Luvani keeps nothing from the
    check. Needs a recogniser with word-aligned transcripts (both Deepgram models have them).
- Reason: the founder's 2026-11-06 staging session felt slow and scripted (problem 2 of
  nine); the council and the founder chose to tune the cascade, then one time-boxed
  half-cascade spike.
- Consequence: priority pricing on every live turn on staging. F967 tracks the lane.
  - **Beginner maxDelay 3,500 ms** (rungs 1-2 and no signed rung; founder 2026-11-07, on
    the pause table in `docs/live-latency-evidence/2026-11-07-pause-endpointing.md`): at
    the 1,200 ms floor, 3,500 cuts the 2.5 s-pause cut-offs from 6/6 to 1/6 and the 3.0 s
    ones from 6/6 to 2/6 at no p50 cost; the price is a misread ending waiting 3.4 s.
    Rungs 3-4 and the moment hold stay at 2,500. Dynamic endpointing was ruled out on the
    same clips (no patience bought, silence added). Synthetic voices; F695 keeps the
    real-learner check. `BEGINNER_ENDPOINTING_MAX_DELAY_MS` in `thinkingTime.ts`.

## VOICE-023 — Flux hears every session, and LiveKit keeps the turn

- Date: 2026-11-07
- Status: accepted
- Decision:
  - Deepgram Flux `flux-general-multi` with language hints `fr` and `en` is the recogniser
    for every session kind: lessons, the guest scene, the mission scene and the
    conversation (`services/tutor-agent/src/recognitionPlan.ts`). The env knob
    `LUVANI_STT_NOVA_KINDS` (a comma list of `lesson`, `scene`, `convo`) puts a kind back
    on nova-3 as before; on staging or production the paid quotes must be regenerated
    with the same value first (`scripts/paidQuotes.mjs` `STAGING_ENV`), or that kind's
    streams are refused as quote-mismatch. The `LUVANI_CONVO_ASR_EXPERIMENT` flag is gone.
  - Lessons and scenes keep the fixed keyterm list (VOICE-017) as Flux keyterms; the
    conversation sends none and skips its phase language switch, so the hints stay
    French and English for the whole session.
  - The paid voice proxy speaks `/v2/listen` (model `flux-general-multi` only, the same
    keyterm caps as nova-3) and forwards to Deepgram's v2 endpoint. The quote strip
    fallback works on v2.
  - LiveKit keeps the turn: Silero VAD, the local turn detector and the VOICE-010 floors
    are unchanged. Flux's own end of turn is not used to commit a turn.
- Reason: English answers scored 0.169 under nova-3 `fr` (F964). Mean word accuracy, lesson
  lines / scene replies / English answers: nova-3 `fr` 0.958 / 1.000 / 0.169; nova-3
  `multi` 0.958 / 0.840 / 0.929 (0.917 / 0.861 / 0.929 with endpointing 100); Flux 0.958 /
  1.000 / 0.950. Measured 2026-11-06 and again 2026-11-07 on a synthetic English-accented
  voice, so it says nothing yet about real beginners.
- Ruled out:
  - nova-3 `multi`: it loses scene French in both runs ("Sur place, merci" heard as
    "Surplasmercy").
  - Flux owning the turn (`turnDetection: 'stt'`) and `eot_*` tuning, for now. On recordings
    with a spliced pause, Flux declared a split inside the pause in 0 of 6 at 0.5 s, 4 of 6
    at 1.0 s, 5 of 6 at 1.5 s and 6 of 6 at 2.0 s, with its end of turn p50 699 ms and p95
    977 ms after the last voiced sample (`scripts/measureFluxEot.mjs`). By reading SDK 1.9,
    LiveKit appends the second half to the same turn while the floor has not committed it,
    so the 2026-10-23 cut-off results hold. They are the next experiment if room latency
    at rungs 3 and 4 matters.
- Consequence: a lesson quote books 2 Flux streams with keyterms ($0.0078 plus $0.0013 a
  minute; Deepgram pricing page read 2026-11-07) and a conversation quote books 2 Flux
  streams at $0.0078. Dry generate gives $2.47 for a lesson and $3.18 for a conversation
  per 600 s session at worst case, so the derived per-account daily budget is $6.40 (was
  $6.80) and the global one $20 (was $21). The guest scene is admitted by `guestSceneGate`
  and is not quoted. Staging quotes need regenerating for the Flux shapes, and a revert
  of this change needs them regenerated again, because admission fails closed on a shape
  the bound quote does not hold. Rungs 3 and 4
  (floor 400 ms) now commit only once Flux's final arrives, about 700 to 1,000 ms after
  the last word; rungs 1 and 2 (floor 1,200 ms) are unchanged.
- Open: room measurement of that latency and calibration on real learners (F695); whether
  to let Flux own the turn. Numbers and the live replay are in `docs/LIVE_VOICE.md`
  "English answers and the recogniser". F964.

## UI-021 — Onboarding: the road to first French, in "Luvani, cozy bold"

- Date: 2026-11-10 (LLM council rounds 2026-11-04 to 2026-11-08; founder answers
  2026-11-10)
- Status: accepted for design (Phase 1). Nothing is built.
  - The build (Phase 2) waits on: the recap (UI-020, `claude/recap`) landing,
    the systemic pass landing, the founder's go, and the 3-beginner baseline,
    which is still open.
  - Numbered UI-021 because UI-020 belongs to `claude/recap`, which lands first.
  - Brief: `handoffs/2026-11-04-onboarding-council-brief.md` (outside the repo).
  - Board: https://claude.ai/artifact/PwjxQYEPToJ1Bw31A4hpjq.
- Decision:
  - **Structure:**
    - Two questions before the scene: goal and level.
    - Interests, confidence, focus and daily time leave the start. Each was
      unread or can be defaulted honestly, and all stay editable in Adjust my
      plan.
    - The launch's Get Started tap goes.
    - Speak or type moves to the Start button, and the microphone is asked only
      on that tap.
    - One Well done page.
    - The tutor keeps its own page.
    - First spoken French on screen 7 (it was 12).
  - **Landing:**
    - The account welcome page stays (founder decision 18).
    - Onboarding then lands on Today. One arrival sheet replaces the violet
      streak pop-up: Toast's face, "Day one, done", the saved French line,
      Remind me (permission only on that tap), an optional daily time, and
      Continue.
    - No plans wall during the arrival session.
    - Today leads with the next scene.
  - **Look ("Luvani, cozy bold", the board's v2, picked by the founder on
    2026-11-10):**
    - Cream paper for the work screens. The soft sky is a rounded window at the
      top of each setup page; it is the one gradient family in onboarding, an
      exception to DESIGN.md's "no gradients", because it is Today's sky
      arriving early.
    - Full-bleed deep morning sky for the bold moments: Welcome (the Hum sun
      rising behind Cloud and Toast), Well done, and the account welcome. On
      those colour grounds the primary is the sun pill with ink words, as
      DESIGN.md's "On a colour ground" sets.
    - Chunky raised tiles in Today's stat-tile language for answers, choices and
      tutors. The lip is the only elevation; the one shadow is under the arrival
      sheet.
    - The plan is a tilted café postcard with a "Today" stamp.
    - The refined Outfit ramp, with no Black or ExtraBold in onboarding.
    - Outfit only, with no serif for French; the 2026-11-02 look decision
      stands.
    - One accent, brand blue.
    - The radius rule: pills for actions, cards 20, tiles 18, inputs 14.
    - Continuous (squircle) corners.
    - On paper, the ink primary pill with a subtle 3 pt lip that sinks on
      press-in.
    - The display line on the colour moments stays Bold (the founder kept it at
      Bold).
  - **Motion:**
    - One press feel.
    - Page moves that show their direction (`PageArrival`).
    - One celebration peak, on Well done.
  - **Mascots:**
    - Three counted moments: Cloud and Toast on Welcome, Cloud's cheer on Well
      done, Toast on the arrival sheet. Cloud as the mic in the café scene is
      not counted.
    - The mascot lane is asked for Cloud's wave pose for Welcome; until it
      lands, Cloud is idle with a blink.
  - **Extras:**
    - Welcome greets by the hour (Bonjour or Bonsoir).
    - One line from the founder on Well done, in the founder's own words (not
      yet given).
  - **Queue:** onboarding stays at 6, after the recap and the systemic pass.
- Reason:
  - Twelve screens and six required questions came before any French, and two of
    the answers were never read.
  - The landing spent the first win.
  - Onboarding was still on the C2 parts: five band colours and four button
    looks.
  - The council worked from Mobbin's study of 1,460 onboarding flows and about
    45 Appllama onboarding screens (Duolingo, Headspace, Balance, Finch).
- Consequence:
  - Build steps S1 to S16 are in the brief. S14 now keeps `AccountWelcome` and
    turns `HomeArrival`'s streak modal into the arrival sheet.
  - Three landing defects, found by reading the code, are to be reproduced
    test-first:
    - Today's starter-card hero for a guest scene;
    - the launch wall on the arrival day;
    - the hidden phrasebook toast.
  - The radius rule and continuous corners differ from `theme.ts` today (card
    24, tile 20, field 16). The systemic pass or this build decides where the
    tokens change.

## UI-022 — Privacy: four short paragraphs, the title in the back row once scrolled, full ink, section links

- Date: 2026-11-10
- Status: accepted (founder picked direction C on the Privacy board and approved every
  changed sentence as written). Board https://claude.ai/artifact/BNXptj7mu6f7tZG8RZTrkQ.
  Numbered UI-022 because UI-020 belongs to `claude/recap` and UI-021 to onboarding
  (a18bfb07), which land first.
- Context: ten privacy items. Five were already yes (2026-11-06) with the toast edge;
  four ideas of 2026-11-07 were queued for a board because two competed with them.
  The board showed they compete less than they seemed: one row per service would have
  listed the first paragraph while the split works on the second, and the first-run
  sheet needs its hairline whichever scroll edge the Privacy screen takes.
- Decision:
  - **"Who else sees it"**: its long second paragraph becomes four: the live turn,
    remembered details and goals, the earlier mistake beside the curated correction,
    and what pause covers, which says the difference between the two once. Three
    sentences are reworded; the meaning stays as it was, including the adaptive
    interruption sentences (VOICE-022). Not one row per service.
  - **The Privacy screen once scrolled**: the small title moves into the back-disc row
    with a hairline in the line token. The first-run sheet keeps its title and gains
    the hairline under it once scrolled (the shared `Sheet`).
  - **Body text in full ink**; the intro stays muted.
  - **Section links** under the intro, on the screen and on the web page.
  - **The public pages in Outfit**, served from the same site: body 17/25, title
    ExtraBold 34/38, headings 20/25.
  - **The Profile pause line** is reworded to name the earlier mistake it keeps out,
    rather than gaining a second line.
  - **The saved-phrase toast** gets a 1.5pt edge in `b.dark.line` (#514967) in every
    mode, because it cannot read the mode where it is drawn.

## VOICE-024 — The tutor's words arrive with its voice, and words said over it are shown

- Date: 2026-11-17
- Status: accepted (founder's answers to the voice-latency contract, 2026-11-17, Q1, Q4, Q5)
- Decision:
  - **The early tutor-line (F988).** When a reply is spoken before its whole turn has
    arrived, the worker publishes a `tutor-line` frame (narration, the spoken coach line,
    the reply's French) in the same step as the `say`, under the turn id the later view
    reuses. The view (English, support, goal ticks, recap) still waits for the checkpoint.
    A refused checkpoint after an early line publishes no view: the learner has heard and
    seen that French, and the room ends as before.
  - **The spoken coach line is a tutor line.** A view whose coach line was spoken (an
    English reach or a way back) carries `coachSpoken: true`. The coach notice stays for
    now, so the words can show twice (Q5); removing it belongs to the design partnership.
  - **The overheard line (F987).** Words the SDK dropped because they were said over an
    uninterruptible tutor line are shown as their own `overheard` frame before the next
    turn's line, after the safety check. They are not answered, not sent to the brain and
    not counted as a reply (Q4); the silence rescue still covers a stuck learner. It is a
    new tag so an older app drops it instead of counting it.
  - Captions, the join and the overheard line ship behind `LUVANI_LEARNER_CAPTIONS`, off by
    default and switched on at the device session (VOICE-022). `LUVANI_STREAM_TURN=0`
    turns off all early speech, including the early tutor-line.
- Reason: on 2026-11-10 the learner heard each reply seconds before its text appeared, and
  lost their own words whenever they overlapped an uninterruptible line ("skipping user
  input"). The early text costs nothing the learner was not already hearing.
- Ruled out: publishing the provisional view early (it shows undecided support and goals
  and moves the rescue clock); captions with no overheard line (the words would appear,
  then vanish); a timer to settle dropped words (it guesses at SDK commit timing).

## UI-023 — The systemic pass: one radius rule, two card parts, one quiet action, eyebrows folded, type roles

- Date: 2026-11-16 (the founder's board answers); contract approved 2026-11-17
- Status: accepted and built on `claude/systemic`. Landing waits on the founder's OK
  on the after shots.
  - Board: https://claude.ai/artifact/5ckVkiWUqifAc9pq31pbd9. The founder took all
    eight answers as recommended.
  - Brief: `handoffs/2026-11-10-systemic-pass-brief.md` (outside the repo). Change
    record: [docs/changes/systemic.md](docs/changes/systemic.md).
  - Screen queue 5, the pass the founder put between the recap and onboarding on
    2026-11-03.
- Context:
  - The same kind of tap (a primary, a choice, a quiet action, a row) looked and
    pressed four different ways, so each screen's one focal point competed with
    kickers, second headlines and stray button styles.
  - UI-021 chose a radius rule, continuous corners and a subtle 3pt lip for
    onboarding, and left "the systemic pass or this build" to decide where the
    tokens change.
- Decision:
  - **Q1, radius and press, app-wide.** One radius scale: pill 999, card 20,
    tile 18, field 14, with inset 12, mark 8 and nib 4 for nested marks. The
    feature radius folds into card. Corners are continuous on iOS. Every ink
    primary pill sits on a 3pt lip and sinks 2pt into it.
  - **Q2, BoldChoice and BoldButton.** `BoldChoice` folds into `Choice`, and
    `Choice` draws the raised tile everywhere. `BoldButton` stays on purpose, as
    the named alias of `PillButton` whose one addition is the wake glint.
  - **Q3, two card parts.** `Card` groups: flat, never nested, and never holding
    a `LipTile`. `LipTile` is anything pressed as a game button, a choice, an
    answer or a stat. `ColourCard` is the one colour surface.
  - **Q4, one quiet action.** A row opens with a chevron and carries no action
    word. At most one underlined word sits under a primary. `OutlineButton`
    folds into `GhostButton`.
  - **Q5, eyebrows.** They retire on Today, every drill stage and the shared
    parts; the rest go with each screen's redesign. The unslop scan counts them
    so the number cannot rise.
  - **Q6, literal radii.** Every literal radius outside onboarding and the tab
    bar moves to the scale.
  - **Q7, type roles.** The scale is named by role, and the greeting fits its
    column at every text size (F957).
  - **Q8, the queued Today rows, all four:** held at Starter, the hero's
    secondaries on a pastel, the hero loading in one look, and the 320 hero
    title through `fitTitle`.
  - **Contract approval (2026-11-17):** Today's hero buttons move from `BButton`
    to `PillButton`, so the lip reaches Today. Bands and sheets follow the rule
    down to 20, judged at the after shots.
- Revisits D7 (come alive, "Buttons stay flat with richer motion. No 3D lip."):
  - Q1 and Q2 give the ink primary and every `Choice` a lip. The lip is a View
    under the face, never a shadow, so the flat look and the press motion D7
    asked for stay.
  - A choice not chosen keeps its field ring (F921 needs 3:1), not the 2pt line
    hairline the contract first drew. On a white card its face is the paper, so
    a choice never matches its ground.
- Reason:
  - The founder's 2026-11-03 council call: one pass in the shared parts, not a
    fix in every screen session.
  - Onboarding (queue 6) assumes one action style and one `Choice` when it
    starts.
- Consequence:
  - Onboarding's own literal radii and bands stay until its build. The tab bar
    keeps its sizes (UI-018 owns it).
  - Eyebrows on Journey, Speak, Practice, Recap, Profile, the answer sheet's
    "Notice" and the fix sheet's "Try this" stay until those screens' redesigns.
  - "At most one underlined word under a primary" applies to Today only for now.
  - Ledger: F990 to F999, with F954 and F957 fixed by the pass.

## UI-024 — Onboarding review: a big Bonjour with a small waking Cloud on Welcome

- Date: 2026-11-18
- Status: accepted (founder, onboarding review; amends UI-021, nothing built yet)
- Context: the founder asked for a review of the onboarding's structure and design
  against reference apps, and for mascot options. The review
  (https://claude.ai/artifact/VRbgm8WP25MjhGYThNPgKb; full report in
  `handoffs/2026-11-17-onboarding-review-research.md`) walked Duolingo, Praktika,
  Speak, Loora, Babbel and Finch on Appllama. None of them reaches real speaking
  inside onboarding; UI-021 already puts first French on screen 7.
- Decision:
  - Build UI-021 cozy bold as decided, now that the systemic pass (UI-023) has landed.
  - Welcome: a big Outfit Bonjour, or Bonsoir by the hour, with a small Cloud that
    wakes from the sky and waves once. This replaces UI-021's "Cloud and Toast on
    Welcome". The sky wake is direction C, on Welcome only.
  - Everywhere else, direction A: Cloud's cheer on Well done, and Toast on the
    arrival sheet with one new hop pose. Still three counted moments.
  - No mascot on the setup questions: the "never on the question" rule stands,
    and the current band art leaves the question.
  - A tap-to-hear French bubble on Welcome, with no microphone, before the two
    questions.
  - Welcome says "a short café conversation" until the scene's typical length is
    measured; no minutes are promised before then.
  - The 3-beginner baseline runs on today's flow before the build.
  - Well done keeps "Well done! You practised French. That's a real step forward."
  - Cloud's wave and Toast's hop are drawn in a short mascot session before the
    onboarding build, from the Mascots board drawing.
- Consequence: the onboarding build waits on the mascot session, the baseline and
  a timing of the café scene. Toast gains its first pose.

## REV-002 — Today's one fix is free on every plan
- Date: 2026-11-18, founder ("Yes, unlock it").
- Context: Today's "One fix to try" hero is the newest conversation's first
  correction. For a free learner it drew a lock and opened the Wall, though the same
  fix is already free as the recap's "Practise this phrase" drill.
- Decision: the hero opens straight into its drill for every plan, one fix a day
  from the learner's own newest conversation. The rest of D24's lock stays: Your
  fixes, older fixes, "Comes up often", Then and now and spaced review of
  conversation phrases stay Core and Max.
- Consequence: `oneFix` carries no lock and Home's tap navigates to the drill
  (`home/todayView.ts`, `tabs/HomeTab.tsx`); `fixesLocked` still locks Your fixes.

## REV-003 — Spaced review of conversation phrases is free on every plan

- Date: 2026-11-18
- Status: accepted (founder, "Yes, unlock (Recommended)": "Free learners review
  conversation phrases. Your fixes, Then and now and sound practice stay paid.")
- Number: REV-002 is taken on `claude/free-fix` (Today's one fix), so this is REV-003.
- Context: D24's addendum (2026-10-20) held conversation-only phrases out of a free
  learner's Review behind one calm row. Spaced review costs no live minutes and is
  the practice that most clearly teaches.
- Decision: Review deals every due phrase on every plan, conversation phrases
  included, and draws no held-back row. Drills of a whole conversation pack
  (`conversationPractice`), Your fixes, Then and now, sound practice and the Max
  doors stay paid.
- Consequence: `review/freeTier.ts` reads no lock; Home's review row and card
  (`home/todayView.ts` `reviewRow`, `tabs/HomeTab.tsx`, `practice/NextTaskCard.tsx`)
  follow the same deal. The plans page's free list reads "Review of every phrase
  you keep". The `conversationPractice` capability now guards pack drills only. Its comment in
  `purchases/capabilities.ts` still reads "Review and drills", kept because
  `wall/moneyUntouched.test.ts` pins that file's hash; it now covers pack drills only.

## REV-004 — Free earn-back once every 30 days, and a freeze banked by a two-practice day

- Date: 2026-11-18
- Status: accepted (amends D4, D19 and D23; recorded as D26 and D27 in
  [docs/come-alive/README.md](docs/come-alive/README.md); supersedes
  [game.md](docs/come-alive/game.md) §2.4)
- Decision: the founder chose, in chat, after the `/forge` contract
  `.forge/earn-back-bank/contract.md`:
  - **Free earn-back (D26).** The free and lapsed plans repair a streak once
    every 30 days (`FREE_REPAIR_EVERY_DAYS`); paid plans stay at once every 7
    (D19). The same window and two practices earn it. A repair used under any
    plan counts against the current plan's limit.
  - **Bank a freeze (D27).** A day with two finished practices banks one
    freeze above the plan's cap, one slot only. It is spent first, and earned
    again no sooner than 7 days after the day it covered. It never covers a
    day before it was earned, and an unknown plan holds none.
  - **Copy.** The spent line reads "You can repair a streak once every 30
    days. Paid plans add a second freeze and a repair every week." The freeze
    card's plan row reads "A second freeze and a repair every week", its sub
    line "One is banked from a day with two practices", and its paragraph
    ends "Two practices in one day bank one more." The plans page says "Paid
    plans add a second streak freeze and a streak repair every week."
  - **No plan at the moment of loss.** While a free learner's repair is open,
    the Streak screen shows the repair card and no plan line or plan row.
- Reason: a learner who slips keeps a way back that is paid for in practice,
  not money. Two practices in a day buy one spare day of cover. The 7-day
  refill stops a run being carried on alternate days.
- Consequence:
  - No stored change, no migration, no new cover kind: the bank is read from
    synced sittings and covers, and settle and the reminder planner read the
    same rule (`freezeCoverDays`), so the D25 save line moves a day later
    when a freeze is banked.
  - Two-practice days from before the update count, a one-time gift.
  - The paid edge is now a weekly repair against every 30 days, and the second
    freeze.
  - No notification names a repair or the bank.
  - Tests: core `repair.test.ts`, `freeze.test.ts`; mobile `settle.test.ts`,
    `streakScreenView.test.ts`, `guilt.test.ts`, `reminders/plan.test.ts`,
    `capabilities.test.ts` (F1265 to F1272).

## UI-025 — Board A, streak moments: four quiet moments, one freeze mark, the Streak screen and reminders kept

- Date: 2026-11-19
- Status: accepted (founder, in chat, on Board A https://claude.ai/artifact/CLX8S923UgzquSoDE58ctd and the plan-time
  design review that followed)
- Decision:
  - The Streak screen stays as it is, apart from one shared freeze mark: its outlined snowflake becomes `FreezeMark`
    (T3.1).
  - The reminder lines stay as built; the queued reminder proposals are not taken.
  - Four moments from the A row: a run a freeze carried gets a quiet paper takeover titled "{n} days of French." with the
    lifetime line (no "Saved.", which would be loss wording); "A freeze covered yesterday." in Today's nudge slot, once
    per covered day; "Your {n}-day streak is back." when a repair is kept, with the number the Streak screen promised and
    the lifetime line; "One freeze banked" as a row on the ending of the practice that earned it.
  - A repair and a milestone in one practice make one takeover: the milestone, carrying "Your streak is back." as a row.
  - Talk days (T1.4) get their own small board before any code.
- Consequence: built on `claude/board-a` and landed as PR #45; no stored-shape change beyond a day-scoped seen kind.

## LEARN-019 — In free conversation, a reply right after help is not the learner's own

- Date: 2026-11-18
- Status: accepted (founder, "Stop after hint or line"; extends LEARN-001)
- Decision: in free conversation, a good reply on an exchange where the app had
  shown the hint or the full line (`assistanceDepth > 0`) earns no unassisted
  credit. Some sessions therefore no longer earn the +10 XP bonus or the "held on
  their own" line.
- Reason: LEARN-001 kept help out of `timesUsedWell`, but the free-conversation
  ladder still counted a helped reply as the learner's own.
- Consequence: past sessions are not changed. `packages/brain/src/engine/conversation.ts`
  passes `assisted` to `applyTurn`, and PEDAGOGY.md "Help is not independence" says
  so in one sentence. F1121, PR #43.

## VOICE-025 — Retries one second apart, and the cap ends with the line, the recap, then the close

- Date: 2026-11-18
- Status: accepted (founder, "1 s apart, then probe" and "Line, recap, close").
  Built in PR #44, which lands only after the founder's device run to the cap.
- Decision:
  - A live session's heartbeat, turn save and claim wait 1 s between failed tries,
    bounded by the lease time left. Attempt counts are unchanged. Once the
    lifecycle has stopped, settlement tries go back to back, as before (F1319).
  - At the cap, paid voice stops, the existing time-limit line is sent, the session
    settles and the recap shows, then the room closes within 5 s. No new words.
  - One exception (F1320): if the tutor's warm goodbye is already playing at the
    cap, the line is skipped. The recap and the close still happen.
  - The probe: restart the staging token server during a live session, note how
    long its refusals last, and widen the spacing only if they outlast it.
- Reason: three instant refusals spent a session's heartbeat tries in one
  millisecond, and a session stopped at its cap showed "The connection dropped and
  this session could not be saved" instead of the recap.
- Consequence: F1106, F1107, F1308, F1309, F1319 and F1320. A lost lease still
  disconnects at once with no line, and guest scenes keep their own stop. F1321 to
  F1323 stay open for a scene slice.

## DEV-004 — Whole-code review, wave 2: the founder's backend answers

- Date: 2026-11-18
- Status: accepted (founder, in chat, during Phase 4 wave 2)
- Decision:
  - **`minutes_refused` (F1099): "Yes, record it".** A paid reservation the
    database refuses (402) records `minutes_refused` when the learner allows
    analytics. The privacy notice already names the event. PR #40.
  - **Store errors (F1091): "Treat as service failure".** The session lease uses
    the shared Upstash helper, and a store error on acquire is the route's internal
    error, not a 409 busy session. PR #37.
  - **Guest concurrency (F867): "No cap now".** F867 stays open: a guest
    concurrency cap is decided before the daily guest scene ceiling (24) is raised.
  - **The spend script (B3a-8): "Delete it".** `services/tutor-agent/src/verify/brainSpend.ts`
    is removed, with a note in F101. PR #38.
  - **The HTTP survival harness (F1065): "Land without it".** After five judge
    rounds it passed 239 of 240 runs under 8-way load, and the one failure never
    reproduced. It runs by hand (`scripts/verifyHttpBoundary.manual.mjs`) and is out
    of the gate. F1065, F1300, F1303 and F1305 stay open as P2 until a diagnostic run
    finds the cause. PR #39.
- Reason: the review's plan leaves to the founder anything a learner sees, hears,
  pays or has stored, and each of these was such a choice.
- Consequence: recorded once, after the wave 2 merges (faster stages, 2026-11-19).

## DEV-005 — Whole-code review, before wave 3: the founder's product answers

- Date: 2026-11-23
- Status: accepted (founder, in chat, the one sitting before wave 3)
- Decision:
  - **Numbers (F55): "Trial in the hotel".** The hotel's take-key beat asks the
    learner to say the floor back. A missed number gets the usual rescue, so
    nobody is stranded. Other missions keep their numbers optional for now.
  - **The XP quest (F859): "Retire the XP quest".** "Earn {n} XP" leaves Today's
    quests. The stretch slot keeps its other five, and XP stays the reward chip.
  - **Saved text (F860): "Open that conversation".** Opening saved text from one
    conversation opens that conversation, with the full list one step back.
  - **Offline practice (F855): "Work offline".** Conversation practice opens from
    the phone's copy when the server cannot be reached, but not when the
    conversation was deleted. Practice may then say "Works offline once unlocked".
- Reason: each is something a learner sees or does, which the review's plan leaves
  to the founder.
- Consequence: built in wave 3, F55 and F859 with M4b and F860 and F855 with M1.
  The other five plan entries needed no founder call: F637 and F642 are built or
  superseded and close in M2, F564 closes in M1, F271 is an engineering pin in M1,
  and F868 stays accepted under UI-011 until the store accounts exist.

## UI-026 — Talk days board: two rows of named chips, a blocked day says why

- Date: 2026-11-19
- Status: accepted (founder, in chat, on the talk-day board https://claude.ai/artifact/CM4LPsGRMzPj3bhzbqruGf)
- Decision:
  - Direction A: seven named chips in two rows (four and three); a day next to a chosen one cannot be picked and says
    why in words ("next to Mon"). Up to three days, never two next to each other, the week wrapping. One rule for
    every plan; guests and an unknown plan get none.
  - Step 2 of the reminder ask follows a successful "Remind me": "Which days will you talk to {tutor}?", "Use these
    days" and "Not now" (which keeps the reminder on). "Step 1 of 2" and "Step 2 of 2" sit under their headings.
  - Settings shows a "Talk days" row only while the daily reminder is on, opening the same chips with "Save" and
    "Turn off talk days".
  - On a talk day, when a conversation can start, the reminder reads "A conversation with {tutor} today" and opens
    Speak ("{tutor} is free to talk again" when the free conversation came back before the slot). A missed talk day
    says nothing.
- Consequence: built as T1.4 and landed as PR #47; `talkDays` is an optional field on the stored reminder choice
  (still version 2).

## DEV-006 — Whole-code review, wave 3: the founder's answers

- Date: 2026-11-24
- Status: accepted (founder, in chat, during Phase 4 wave 3; every answer the recommended option)
- Decision:
  - **Tab names (F1172): "Real tab, plain Back".** Learner copy names the tab the
    learner really lands on (Journey, Speak, Today), and a button that only goes back
    says plain "Back". Follow-ups: the unread-lesson button is plain "Back" (F1327);
    "Tutor history" becomes "your conversations"; the Your conversations page has no
    eyebrow label.
  - **Practice XP after help (F1152): "No XP".** A phrase that had help earns no XP in
    that sitting.
  - **Review after Again (F1153): "Back tomorrow, same stage".** A card marked Again,
    then Got it or Easy in the same sitting, counts as helped recall.
  - **Out of minutes (F1134): "You've used your speaking time"** for every paid plan.
  - **Reset link then relaunch (F1137): reopen on "Set a new password".**
  - **Weekly help line (F1173): "mostly" only above half;** otherwise "This week was a
    mix. Some scenes took more help than others."
  - **Friends refresh (F1179):** keep the list and show the existing error line above it.
  - **Short daily take (F1160):** "That one was very short. Try once more when you are
    ready."
  - **Web export too large (F1131):** say why, with the existing line.
  - **Saved text door (F860):** "Saved conversation text", inside the opened conversation.
  - **The tutor-remembers line (continuity.ts):** delete it.
  - **The error-screen transcript:** leave it for a board.
  - **Type roles (F1188):** keep the DESIGN.md table, delete the unread code list.
  - **Figma reference files (F1189):** keep them.
  - **Terms age wording (F1142):** "By starting practice, creating an account or
    continuing, you confirm that you meet this minimum age and agree to these Terms."
    Built after legal review and after PR #28.
  - **toqr licence (F1143):** show the MIT text on Acknowledgements, pending legal advice.
  - **Failed font load (F1165), status colour (F1180), "1 minute" (F1181):** approved as
    written.
  - **Bug fixes:** every confirmed wave 3 fix that adds no new words is approved;
    anything with new words still comes to the founder.
- Reason: the review's plan leaves to the founder anything a learner sees, hears, pays or
  has stored.
- Consequence: built slice by slice from `.forge/review-m1` to `review-m6`; landed so far:
  F1324 (#48), M2a (#49), F1165 (#50), F1172 and F1327 (#51), the sound check fixes
  F1144 to F1147, F1328 and F1329 (#52).

## DEV-007 — The lean workflow: risk tiers, one audit, one review

- Date: 2026-12-06
- Status: accepted (founder, in chat, four answers on 2026-12-06)
- Decision:
  - **Who builds: "Opus builds, delegates by need".** Opus does low and standard work
    itself and delegates only when work splits into parallel parts or would overflow its
    context.
  - **High risk: "New shape, Fable high".** Opus plans, one `design-architect` audit on
    Fable at high, Opus builds, one Sonnet `push-reviewer` review, at most two fix
    cycles; this replaces the `/forge` judge loop, and `work-judge` runs only when the
    founder asks.
  - **Push check: "Scale by risk".** Every push gets the gate and the browser pass or
    smoke; standard and high add one Sonnet review; frontend adds one design review
    (`unslop-reviewer` with both checklists); high and main add `/security-review`.
  - **CLAUDE.md: "One short guide, details moved".** Every founder rule stays, written
    once; long procedures live in the commands and docs.
- Reason: fewer model calls for the same verified quality, within a weekly usage
  allowance.
- Consequence: the push guard (`scripts/push-check-guard.mjs`) tiers stamps: `--tier`
  and `--design` replace `--impeccable` and `--unslop`, and a low-tier stamp may skip the
  review only when every changed path is in `apps/mobile/`, `packages/core/`, `docs/` or
  a root `*.md`. Mercury's routing moves to `MERCURY.md`.
- Sources: [forge](.claude/commands/forge.md), [push-check](.claude/commands/push-check.md),
  [FORGE.md](docs/FORGE.md).

## UI-027 — The redesign builds Citron and Corail behind a flag, pinned off

- Date: 2026-12-07
- Status: accepted (founder, stage 6 plan approval, 2026-12-07)
- Decision:
  - The direction is Citron and Corail, from the stage 4 boards and the stage 5 tokens.
  - Both are built behind `EXPO_PUBLIC_LUVANI_REDESIGN`, pinned "0" in staging, production
    and the hosted preview. Only a local development build can turn it on.
  - A route or a named non-route surface (`SURFACES`) draws the new look only with the flag
    on and its name in `REDESIGN_READY` (`nav/redesignReady.ts`). The list starts empty.
  - The theme choice is per device (`@luvani/look-theme/v1`), never per account, and is
    read only with the flag on. Settings shows a Theme row only with the flag on.
  - Both themes are kept until the founder picks one on a phone after S3.
- Consequence: Bright Luvani governs every other screen until S11. DESIGN.md "Citron and
  Corail (building behind the flag)" records the tokens; F1374 to F1380 pin the invariants.
- Sources: `handoffs/redesign-2026-12/stage6/plan.md`, `stage5/tokens.md` there.

## UI-028 — Mélange replaces Citron and Corail: one theme, behind the same flag

- Date: 2026-12-16
- Status: accepted (founder, Mélange pick and MF plan approval, 2026-12-16)
- Decision:
  - The redesign is one theme, Mélange: Holo's outlined pills, Pervenche's cards, periwinkle
    with pink and orange, ink on a pale grey ground, and M6's dark mode. It still builds
    behind `EXPO_PUBLIC_LUVANI_REDESIGN`, pinned "0", and the ready list (UI-027).
  - The theme choice is retired: `@luvani/look-theme/v1`, the Settings Theme row and the
    preview's `&look=` are gone, with no migration, because the row only ever showed with
    the flag on and no learner build turns it on.
  - The room is the near-black stage in both modes (`lookSet(mode, room)`).
  - Cloud wears one set and never sits on a dark ground: in dark and in the room only
    periwinkle takes it (`cloudGroundAllowed`).
  - A shape that alone shows a state is outlined in ink or muted; a shape that only
    decorates takes the `line` colour.
  - **The shadow exception.** The card and the tab bar cast the boards' soft lift in light
    only. They are the only shadows in the new look, each allowed by exact line in
    `surfaceContract.test.ts`; Bright Luvani's no-shadow rule is otherwise unchanged.
  - Gabarito 500, 700 and 800 (OFL) replace Bricolage Grotesque, Figtree, Baloo 2 and Nunito.
    The Acknowledgements screen credits Gabarito when a flag-off build first ships it (S11).
  - The dark error is `#FF8A8A` (founder, 2026-12-16); light keeps `#B3261E`.
- Consequence: DESIGN.md "Mélange (building behind the flag)" records the tokens and parts;
  F1610 to F1616 pin the invariants. Every stage in flight moves to one theme when it merges
  (`handoffs/redesign-2026-12/stage6/waves.md`). UI-027's two-theme and device-choice
  clauses are replaced; the flag and the ready list stand.
- Sources: `handoffs/redesign-2026-12/stage6/melange-plan.md`, `six-directions/MIX.md` and
  `six-directions/palettes.json` (key `melange`) there.
