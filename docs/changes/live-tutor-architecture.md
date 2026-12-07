# Live tutor architecture (contract)

- **Written:** 2026-11-29 by design-architect (Fable 5.2, medium), read-only, from origin/main 0d2bd87e.
- **Status:** APPROVED by the founder on 2026-11-29 ("start phase 0"). Phase 0 landed in PRs #60 and #61. Amendment 1 (phases 1 and 2) approved on 2026-11-30.
- **Founder conditions (2026-11-29):**
  - **Check in before any API change.** No phase changes a live vendor or model (STT, LLM, TTS or realtime) until the founder has seen the numbers and said yes. That covers phase 1's verifier, phase 3's recogniser, phase 4's voice and phase 5.
  - **Phase 1 waits on F1345 and F1346.** It does not start until both are closed: F1345 is the baseline bench numbers from the founder's recordings, and F1346 is the first staging latency line.

## Amendment 1 (2026-11-30): phases 1 and 2
This section supersedes "How judging works", Phases 1 and 2, their "Files to touch" and their ledger rows below. The original text is kept for the record.

- **Written:** 2026-11-30 by design-architect (Fable 5.2, medium), read-only, on main f3cdfd6b, from the founder's bench results.
- **Status:** APPROVED by the founder on 2026-11-30 in one question round. Every answer was the recommended option:
  1. **Amendment:** approved with no verifier. F1338 is not built, and no new OpenAI call or quote is added.
  2. **Default strictness for A2 and above:** Balanced at every level until hearing passes its bar in phase 3. F1340 is filed and not built in phase 2.
  3. **Display:** a withheld correction shows nothing. With-help is recorded now, tagged recogniser-suspect when the recogniser may be at fault, and drawn later as a third Recap mark through a redesign stage.
  4. **Founder's time:** one staging conversation (F1346), 24 lines re-recorded, and about 20 corrections labelled.
- **Orchestrator spot-checks (all held):**
  - the bench judge gets the learner line and the correction but no quote (`bench/run.ts:207-240`);
  - `createProfile` writes `strictness: 'balanced'` (`profile.ts:168`);
  - the Flux plugin maps each word to text plus confidence (`agents-plugin-deepgram/dist/stt_v2.js:429-436`);
  - `blocking-error` on exact words: 0/35 wrong lines in both runs. Over Flux it was on 4/17 controls in both runs.

### Three bench facts that don't hold as stated

1. **"Precision 67%" is mostly a judge defect.** The bench judge sees the whole learner line and the correction with no quote, and it requires `meaningKept`. So it rejects correct fragment fixes ("le voiture -> la voiture: only a fragment"). That accounts for 10 of terra's 12 rejections.
   - Scored against the authored fix, the live brain made 36 findings on exact words:
     - 30 contain the authored fix;
     - 4 are valid alternatives;
     - 1 is the x01 recast;
     - 1 is doubtful: a02, "très bien -> super", which is the textbook-phrasing F1336 targets.
   - So on exact words the live brain is at or near the 95% bar already.
2. **"65% false flags over Flux" counts any finding.**
   - Of the 11/17 controls with a finding, only 6 were shown inline; the rest were held for the recap.
   - All 12 findings on controls quote words the founder never said.
   - Of the 6 shown inline:
     - 4 are `blocking-error` on garbled text;
     - 1 is x01, the intended recast;
     - 1 is c05, where all five recognisers heard "ta amie".
3. **"49% flagged over Flux" gives too much credit.**
   - Flux kept the mistake in only 10 of 35 lines.
   - Of the 17 flags, 9 are on kept spans, 7 on lost spans and 1 on a fixed span. The honest ceiling over Flux is 10/35.

### What this solves
The tutor corrects words the learner never said because it trusts a transcript that is wrong about half the time. The bench that should prove a fix also mis-scores precision and detection.

### Assumptions (stop and ask if any is false)
- **A1.** The founder's 0.468 WER is representative of learner speech. If it is specific to the recordings (streamed at twice real time, `stt.ts:95-97`), every Flux number here is pessimistic.
- **A2.** The sibling session's "brain over saved transcripts" path lands in the bench. Phase 1's Flux-side bar needs that capability, not its Scribe result.
- **A3.** Changing the turn system prompt (F1336) may change the paid quote hash. This is not verified. The builder runs the quote check first. If it mismatches, quote regeneration and owner-run SQL need the founder.
- **A4.** Lesson ladder rungs run 1 to 4 and are readable where `matchAcceptable` is called (`session.ts:285`).
- **A5.** A conversation beat that is behind the current beat and not in `evidencedBeatIds` was passed by a forced advance. The builder confirms this (`conversation.ts:845` also advances on `beatDone`).
- **A6.** The bench has no genuinely off-scene learner line, so the cost of R2 on real blocking errors is unmeasured.

### How judging works (replacement)
- **The gate runs in code, is always on behind `LUVANI_CORRECTION_GATE`, and has two rules today.**
  - It filters `turn.coach` before `integrateTurn` and `applyTurnToProfile` (`convo.ts:3161-3163`).
  - So a withheld finding is not shown, not spoken, not kept for the recap and not written to the profile.
  - **R1, quote in transcript.** A finding survives only if its quote is in the words the brain was given (`correctionSourceMatches`, already used at `convo.ts:3425`).
  - **R2, a blocking-error is never a correction.** When the model says the turn doesn't work in the scene, the tutor asks again in character, and the existing retry and rescue ladder carries on. No `better` is shown or stored.
    - On exact words the brain used `blocking-error` on 0 of 35 wrong lines, so this costs no detection there.
    - Over Flux it cuts controls with an inline correction from 6/17 to 2/17 (x01 and c05).
- **No turn-level confidence threshold.** Line-mean confidence does not separate misheard lines from heard ones (c15: 0.988 at WER 1.12). It trades false flags for leniency one for one: at t=0.95, 4/17 controls and 7/35 errors.
- **R3, per-word confidence on the quoted words, is a measured candidate, not a commitment.**
  - The installed plugin exposes it: Flux words carry text and confidence, with no timings.
  - Today `recognitionConfidence.ts:15` reads only the segment mean, and the dev capture stores one number per segment (`evalCapture.ts:47`).
  - The bench receives the words (`bench/stt.ts:131`) but keeps only their mean.
  - Phase 1 saves the words in both places. R3 is built only if the new recordings pass its bar.
- **No verifier in phase 1.**
  - It cannot know what the learner said, so it cannot fix mishearing.
  - On exact words it lost 11 points of detection (83% against 94%) at 5.5 times the cost.
  - A production verifier is a new OpenAI call and needs the founder's explicit yes.
- **The tutor's own scene line is still not checked live.**

### Phase 1 (replacement): corrections only for words the learner said. Flag `LUVANI_CORRECTION_GATE`.
Order of work:
1. **Repair the bench.** This is dev tooling with no production change.
   - **F1347:** precision is scored by the authored fix, plus a label file.
   - **F1348:** detection over a recogniser is credited only on kept spans, and x01 is scored as a recast.
   - **F1349:** Flux words are saved with their confidence, in the bench and the dev capture.
2. **The founder records 24 lines again:**
   - 12 controls, the 10 error lines Flux kept, and 2 more gender lines;
   - about 90 s of audio, under 5 cents;
   - the deleted audio can't be recovered, so this is the only way to measure R3.
3. **Build** F1336 (unchanged) and R1 and R2 (F1337). Build R3 (F1350) only if step 2 passes its bar.

**Done when.** Counts are pooled over three brain runs. Run-to-run noise is 1/17 against 3/17 on the same input, so no bar rests on one run.

| Bar | Source | Threshold | Baseline |
|---|---|---|---|
| True controls (16, x01 apart) with any finding | exact words | at most 2 of 48 | 0/16 and 2/16 |
| x01 gets an english-to-french recast | exact words | 3 of 3 | 2 of 2 |
| Wrong lines flagged | exact words | at least 95 of 105 | 33/35 twice |
| Shown findings that are right | exact words | at least 95% | about 34/36 |
| True controls with an inline correction | Flux saved transcripts | at most 6 of 48 | 5/16 per run |
| Flagged where Flux kept the mistake | Flux saved transcripts | at least 24 of 30 | 9/10 |
| Controls with any stored finding | Flux saved transcripts | reported; no threshold unless R3 ships | 10/16; 6/16 after R2 |
| End of turn to first audio, p95 | staging | moves by at most 50 ms | F1346 line |
| Added cost | staging | at most $0.004/min | expected $0 |

- **Who judges precision.**
  - Code first: a finding that touches the line's `errorSpan` is right when its `better` contains the authored `fixedSpan`.
  - Everything else goes to a label file outside the repo, keyed by line id, quote and better, with the values right, wrong or pointless. That is about 6 per run, roughly 20 across three runs.
  - The founder labels them, with a French speaker's check where unsure.
  - Terra, now given the quote, is printed beside each label as advisory and is never the bar.
- **R3's bar, on the 24 new recordings:** a floor on the lowest word confidence inside the quote must drop at least 60% of findings whose quote was not said and at most 20% of findings whose quote was said. Otherwise R3 is not built, and stored-finding accuracy waits for phase 3.
- **What the Scribe-brain result changes.**
  - If, over Scribe realtime's transcripts, controls with a finding fall to 3/17 or fewer and kept-span detection is no worse than Flux, phase 3 moves ahead of phase 2 and the founder is asked for a live trial.
  - If controls stay at 7/17 or more, the order stands.
  - R1, R2 and F1336 ship either way.
- **Needs the founder's explicit yes:** a production verifier, any new field in the turn schema, and quote regeneration if A3 bites.
- **Needs none:** R1, R2, R3 (no vendor, model or schema change), the bench repairs, and the dev capture change.
- **Notes from the judge's round 1 (2026-11-30):**
  - The conversation's rescue is the Help hint (`applyRescue({ type: 'help' })`). "Let's take that one together." is the lesson path's line (`packages/core/src/session/session.ts:399`) and is not said in a conversation.
  - The latency bar (end of turn to first audio, p95 within 50 ms) stays open until F1346, the staging latency line, closes.
- **Founder's answer on F1354 (2026-11-30): "A: withhold off-list notes".** With the gate on, a textbook-phrasing finding not on the authored spoken-form list is withheld as R4, not kept for the recap.
- **Judge's round 2 (2026-11-30), F1359:** 2 of 29 ask-again replies over Flux still said "on reprend tranquillement" or "prenez votre temps". With the gate on, an askAgain or rescue turn whose reply fails `asksToRepeat` (`correctionGate.ts`, the bench's own pattern) is replaced by the authored carry-on line, and such a reply is never spoken early. The gated prompt states the rule in its sceneReply paragraph too.

### Phase 2 (replacement): honest strictness. Flag `LUVANI_LEVEL_STRICTNESS`.
- **Matcher, confirmed.**
  - On exact words it false-accepts 17/35: function-word 6, gender 5, word-order 4, conjugation 1, elision 1.
  - At rungs 3 and 4 it will require the small words (`FUNCTION_WORDS`, `types.ts:136`) and word order.
  - A line that fails only the new requirement returns `via: 'near'`, which grades partial and holds the rung (`session.ts:286-287`). It never returns `none`.
- **Does tightening make live false rejects worse?** It would if it rejected. Small words are what STT loses first (`types.ts:131-134`), and Flux already false-rejects 13/17 correct lines. As a near miss, though, it cannot drop a rung or trigger "not quite". The 76% is a hearing problem and belongs to phase 3, so the matcher bar is measured on exact words.
- **Default strictness by level depends on question 1.** Two facts the original contract missed:
  - "The learner has set none" can't be detected, because `createProfile` writes `'balanced'`. A level default needs a chosen mark written by `withStrictness` (`apps/mobile/src/tutor/strictness.ts:121`).
  - The app has its own `strictnessOf` and default (`strictness.ts:42`, `:104`), which feed the chip (`TutorTab.tsx:341`). Both sides must read one shared rule, or the setting lies.
  - Raising strictness over Flux would turn recap-held wrong findings into inline ones: 6 of the 12 control findings are recap-held today.
- **Forced advance as helped.**
  - Conversations already keep it out of `achieved` (`conversation.ts:833`, `:1020`), and lessons already add it to `struggledTurnIds` (`session.ts:328`).
  - What's missing is the named state. `missionTasksFor` gets an optional `helped` per item, derived from existing state, so there's no new pack key and no `tutor_pack_v1` migration (F970).
- **Done when:**
  - **On exact words, rungs 3 and 4:**
    - false accepts are at most 2 of 35, against the original contract's 5% (at most 1). The two that pass are v02, the conjugation line ("Je parler un peu français"), on the one-typo rule, and e04, the elision line ("Non, je habite à Lyon"), on the content route. This phase touches neither rule. Phase 2 work counted 2 of 35 on 2026-11-30 and put the bar change to the work-judge and the founder; the founder accepted it on 2026-11-30 ("Accept 2 of 35");
    - rungs 1 and 2 stay unchanged at 17;
    - false rejects are 0 of 17 at every rung;
    - this runs in the gate.
  - **On recogniser transcripts** (manual, recorded in `accuracy-bench.md`): no control that the lenient matcher accepts or near-misses becomes `none` under the strict one.
  - **The brain** flags at least 68 of 84 wrong lines at A2 and above on exact words over three runs (baseline 26/28 twice). Over Flux it is reported against kept spans only, with no threshold.

### Rejected shapes
- **Mean-confidence threshold.** Measured: no separation.
- **Second-recogniser agreement on the quote.** Controls with a finding fall to 1/17, and so does detection (4/35 with Scribe, 2/35 with Nova-3). It doubles STT cost.
- **A "heard clearly" field in the turn call.** It is a schema change, which means quote regeneration. Over Flux the model already grades 46 of 52 lines poor, so it has no evidence it can tell real errors from garble.
- **Ask again once, then correct on the second try.** The bench can't measure it, and a mishearing tends to repeat.
- **The verifier.** See above.
- **Treating a stored `balanced` as unset.** It would override a learner who chose Balanced.

### Files to touch
**Phase 1**
- `services/brain-playground/src/eval/bench/run.ts`, `metrics.ts`, `stt.ts` and their tests. Owner: implementer-opus-medium.
- `packages/brain/src/prompt/system.ts:153`, `packages/brain/src/engine/grading.ts:55-78`. Owner: tutor-behaviour-engineer.
- `services/tutor-agent/src/correctionGate.ts` (new), `convo.ts:3161` and `evalCapture.ts:47`. Owner: backend-engineer.
- `services/tutor-agent/src/recognitionConfidence.ts:15`. Owner: voice-platform-engineer.
- `.env.example`. Owner: deploy-engineer.
- Docs: `accuracy-bench.md`, `LIVE_VOICE.md`, the contract.
- Removed from phase 1: `correctionJudge.ts`, `client.ts`, `openaiResponses.ts`, `pricing.ts`, `scripts/paidQuotes.mjs`, and the quote-cap migration.

**Phase 2**
- `packages/core/src/lessons/types.ts:199`, `packages/core/src/session/session.ts:285`. Owner: learning-science-engineer.
- `services/brain-playground/src/eval/bench/matcher.test.ts`. Owner: implementer-opus-medium.
- `packages/brain/src/engine/conversation.ts:1017`, `packages/core/src/missions/tasks.ts:25`. Owner: learning-science-engineer.
- Only if question 1 is not "balanced everywhere":
  - `profile.ts:133,168`. Owner: data-engineer.
  - `convo.ts:427`. Owner: tutor-behaviour-engineer.
  - `apps/mobile/src/tutor/strictness.ts`. Owner: frontend-engineer, in step with the redesign.

### Risks
- **Phase 1 makes the tutor quieter over Flux, not more accurate.** Wrong recap findings on misheard words (6/16 controls after R2) stay unless R3 passes. The real fix is hearing.
- **R2 on real blocking errors.** A learner who truly said the wrong thing loses the inline line and gets asked again, then the existing ladder. This is unmeasured; learning-science-engineer reviews it for A0.
- **Misheard correct speech can now end in a forced advance recorded as helped.** That is the recogniser's fault landing on the learner's record, so the capture must count it.
- **Small numbers.** That's why the bars are counts over three runs.
- **The label file is one person's judgement.**
- **F1336 may trip the quote hash (A3).**

### Ledger entries
- **Phase 1 PR:** F1336, F1337, F1347, F1348, F1349, F1350.
- **Phase 2 PR:** F1340, F1341, F1342.
- **Not filed:** F1338 (verifier, P2, reopen on the founder's yes) and F1339 (moved to phase 3 with F989).

| Entry | Sev | Where | Verified by |
|---|---|---|---|
| F1336 The prompt pushes colloquial rewrites of correct French as the product's main finding | P1 | `packages/brain/src/prompt/system.ts:153` | `a textbook-phrasing finding outside the authored list is never shown inline` |
| F1337 A correction is shown for words the learner did not say | P1 | `services/tutor-agent/src/convo.ts:3161` | `a finding whose quote is not in the transcript is not shown, spoken, kept for the recap or written to the profile`; `a blocking-error finding is never shown as a correction and the beat is asked again` |
| F1340 Strictness is the same at A0 and B1 unless the learner finds a hidden setting | P2 (P1 if the default changes) | `services/tutor-agent/src/convo.ts:427` | `a learner who has never chosen a strictness gets the default for their level`; `a learner who chose balanced keeps balanced at every level`; `the app shows the same strictness the tutor uses` |
| F1341 A beat passed by forced advance has no helped state | P2 | `packages/brain/src/engine/conversation.ts:1020` | `a forced advance is recorded as helped, not as achieved` |
| F1342 The matcher ignores small words and word order at every rung | P1 | `packages/core/src/lessons/types.ts:199` | `at rungs 3 and 4 a line with a missing article or swapped order is not accepted, and at rungs 1 and 2 it still is`; `at rungs 3 and 4 a correct line that lost a small word is a near miss, not a rejection`; `the matcher's false-accept rate on the bench's wrong lines stays at or under the pinned ceiling` |
| F1347 The bench counts correct fragment fixes as wrong corrections | P1 | `services/brain-playground/src/eval/bench/run.ts:207` | `a finding on the error span counts as right when its better contains the authored fix`; `a finding off the error span is scored from the label file and listed when unlabelled` |
| F1348 The bench credits flags on garbled lines and counts the English-mix recast as a false flag | P1 | `services/brain-playground/src/eval/bench/run.ts:144` | `over a recogniser transcript an error counts as flagged only when the transcript kept the mistake`; `the english-mix control expects a recast and is not counted as a false flag` |
| F1349 Per-word recognition confidence is thrown away | P2 | `services/tutor-agent/src/recognitionConfidence.ts:15` | `the bench saves each Flux word with its confidence`; `eval capture records per-word confidence for a spoken turn` |
| F1350 A correction can quote words the recogniser was unsure of | P2 | `services/tutor-agent/src/evalCapture.ts:47` | `a finding whose quoted words were heard below the confidence floor is not shown or stored` (built only if R3 passes) |

### Learner-facing copy and states
- **Correction withheld (R1, R2, R3).** Nothing is shown and nothing is said about it: no banner, no "I may have misheard". The dev capture counts it.
- **Tutor asks again (R2).** This is the tutor's own in-character scene reply, which the model already produces on such turns (baseline c15: "Je suis pas sûre d'avoir compris. On reprend tranquillement."). Phase 1 adds no new authored line and no prompt change.
  - Review rule: the tutor owns the miss. It never asks the learner to speak up, slow down or say it more clearly, and never remarks on the pause.
- **Helped beat.** Phase 2 records it and doesn't draw it.
  - Main and the redesign branch draw two states today, "Done" and "Not this time" (`apps/mobile/src/recap/RecapParts.tsx:61-66`).
  - A third row would be a redesign stage. Proposed copy: "With help: <goal>", matching "With help so far" (`apps/mobile/src/home/abilities.ts:41`).
- **Inline corrections** render at `apps/mobile/src/live/useLiveSession.ts:1349-1356`, the same on both branches. These phases change what arrives there, not how it's drawn.
- **Strictness.** The chip and the preferences screen keep the three existing names and glosses (`strictness.ts:67-80`).

### Design review before the build (faster-stages rule, 2026-11-30)
**unslop: pass, 0 slop.** **Impeccable: fix.** Its slop is folded into the plan:
- **R2 asks again at most once per beat.** A second blocking-error on the same beat goes straight to the existing rescue ("Let's take that one together.", DESIGN.md:1874), so the learner is never made to repeat one line (PRODUCT.md:72-74, :237).
  - The ask-again re-asks the tutor's own question in a new form, so the learner answers fresh.
  - New verified-by on F1337: `a second blocking-error on the same beat goes to the rescue, not a second ask-again`.
- **The ask-again tone is enforced.** F1336's prompt edit in `system.ts` gains one sentence: own the miss, re-ask in a new form, never ask the learner to repeat, slow down or speak up, never remark on the pace. "On reprend tranquillement" no longer passes.
  - F1336 already touches the prompt, so this adds no new quote risk beyond A3.
  - A bench report line counts ask-again replies that ask for repetition, volume or pace (must be 0), with a Jev copy check on them (dev tool).
- **The ask-again is a normal tutor turn.** It renders with its English under it (PRODUCT.md:233-235), and it is tested as a turn.
- **One name for helped.** Reuse the existing `'with-help'` state (`apps/mobile/src/home/abilities.ts:39`) instead of a new `helped` field.
- **A forced advance after a withheld or blocking turn is tagged recogniser-suspect** in the dev capture. It is recorded as with-help and not drawn for the learner until the redesign stage and phase 3.
- **The Flow gloss** ("Only what stops the conversation", `strictness.ts:69`) still reads true: the ask-again is what stops the conversation now. No copy change.

**Redesign proposals.** These are queued for a board, never applied, and logged in `docs/DESIGN_PARTNERSHIP.md` ("Proposals from push-check"):
1. A third goal mark on the Recap band for with-help (the `sunDeep` half arc DESIGN.md:921 reserves, or a ring with a small hand), with the accessibility label "With help: <goal>" and no visible prefix (Impeccable, unslop).
2. Until that is drawn, a helped beat shows as "Not this time". The board decides whether it waits for the redesign stage (unslop).
3. A "Not what I said" tap on an inline recast that hides it and feeds the dev capture (Impeccable).
4. On an ask-again turn, the scene's expected reply sits one tap from Help, so a second miss never needs a second spoken attempt (Impeccable).

### Out of scope
- A production verifier, any new turn-schema field, any quote component or quote-cap migration.
- Switching or trialling the recogniser, keyterms, or a second transcript (phase 3).
- A false-reject threshold for the matcher over recogniser transcripts.
- Any screen or layout work, the "Not what I said" button included.
- New authored ask-again lines or prompt changes beyond F1336.
- The matcher's typo rule, and the open matcher items F1199, F1220, F1218 and F1262.
- Committing transcripts or labels to the repo, and capturing learner speech in production.
- Rewriting `convo.ts`; Jev as a live judge.

## Findings that change the brief
- **Jev cannot be the live judge today.** `packages/brain/src/llm/factory.ts:79` disables Jev when `NODE_ENV=production`. Both in-session Jev readers (`canDoEvidence.ts`, `correctionReason.ts`) were inert because no calibration on real French was approved; they were deleted on 2026-12-07 (review of main, M4).
- **Every vendor request is bound by a paid quote.** `scripts/paidQuotes.mjs` hashes model, voice and config per component. Any change to model, STT, TTS or schema is refused as `quote-mismatch` until the quotes are regenerated and the SQL is owner-run.
  - A quote holds at most 16 components. The F989 note says conversations already use 15; that count is not verified.
- **A per-account daily seconds cap already exists.** It is `max_account_daily_seconds` in paid admission (migration `20261004010327`, 1,200 s on staging). Fair use should extend it rather than add a second cap.

## The request (founder, verbatim)
"See which model, that being ChatGPT or ElevenLabs, we have right now — we can change to make the voice tutor feel immersive and really responsive — or which other API can we connect completely to make it much more like a real conversation. Also figure how we can architect this well to make the tutor feel well done in the app and everything connected to it, consider a plan for the architect to make the app flawless from back-end."

## What this actually solves
The tutor cannot yet be trusted as a listener or a teacher. It mishears, asserts wrong French and lets errors pass, and nothing measures that on real speech, so no vendor swap could be shown to help.

## The shape chosen
**Keep the cascade, split authority inside it, and let the bench pick the vendors.**

The cascade already has what Speak's architecture is praised for:
- a separate STT;
- turn detection in code;
- gates decided in code;
- exact-line delivery from cached audio.

What it lacks:
- a second reader on corrections;
- any use of the STT's evidence;
- level-aware strictness;
- measurement.

A vendor swap fixes none of those.

### Target architecture

| Piece | Keep | Change | Seam |
|---|---|---|---|
| Session orchestrator | `LuvaniConversation` in `convo.ts`, on LiveKit Agents 1.9 | No rewrite. New policy goes in pure modules beside it. | The pure-policy pattern of `turnHandling.ts` and `recognitionPlan.ts` |
| Listening | Flux, until the bench says otherwise | Provider becomes a bench-picked option. Conversation keyterms (F989). Per-turn confidence reaches code. | `recognitionPlan.ts`, `recognitionConfidence.ts` |
| Two transcripts | One transcript by default | A second, faithful recogniser, only if the bench shows the chosen STT auto-fixes too often | `recognitionPlan.ts` |
| Judging | The talker still drafts findings in the one turn call | A finding is shown or spoken only after it passes an evidence gate, plus a verifier if the bench requires one | A new `judgeType` on the existing `judge` activity, mirroring `fixLineJudge.ts`; routing stays in `routing.ts` |
| Speaking | ElevenLabs cascade TTS; warm-cache WAVs for exact lines | Model picked by a blind listen plus measured time to first byte | `voiceConfiguration.ts`, `LUVANI_CONVERSATION_TTS_MODEL` |
| Strictness | `SURFACE`, `INLINE_CAP`, the cooldown | Default follows level. The matcher tightens at rungs 3–4 only. | `grading.ts`, `strictnessOf`, `matchAcceptable` |
| Observability | `timing.ts` stages, `formatSessionCost` | A speech-end stage, a verify stage, and one p50/p95 line per session | `timing.ts`, `usage.ts` |
| Eval | The bench on `claude/accuracy-bench` | The deterministic part runs in the gate; the paid part is a manual run; a dev-only capture grows the corpus | `services/brain-playground/src/eval/bench/` |
| Metering, fair use | `CostModel`, paid admission caps | Separate contract (billing) | `meter.ts`, `max_account_daily_seconds` |
| Learner memory, placement, B1/B2 content | As is | Separate contracts | n/a |

### How judging works
> Superseded for phases 1 and 2 by Amendment 1 above.

- **The evidence gate runs in code and is always on.** A finding survives only if:
  - its quote appears in the transcript (`correctionSourceMatches` already exists), and
  - the turn's STT confidence clears a threshold.

  Below the threshold, no correction comes from that turn.
- **The verifier runs only if the bench demands it.**
  - It starts after the scene reply has started speaking, so it is off the first-audio path.
  - A spoken correction waits for the verdict up to a deadline. If the deadline passes, the correction is not spoken; it goes to the recap if the verdict later passes.
  - It fails closed: an unverified correction is never shown.
  - It uses the existing OpenAI Responses adapter with a strict schema. It does not use Jev (disabled in production, uncalibrated), nor the Decisions API yet: that would need a new adapter and quote identity for a latency gain that isn't on the audio path.
- **The tutor's own scene line is not checked live**, because that would add a call before first audio. It is scored offline in the eval.

### Phases
Each phase is behind a flag, ships on its own, and is reverted by turning its flag off. Numbers come from the founder's bench recordings and staging sessions.

**Phase 0: baseline and instruments. No behaviour change.**
- Land the bench and record its numbers in `docs/changes/`.
- Run the brain part in three configurations: Luna at `none` (today), Luna at `low`, and talker plus verifier.
- Add a session latency line and the dev-only eval capture. The capture refuses production and writes outside the repo.
- **Done when:**
  - the report covers all four metric families;
  - a staging session logs p50 and p95 for speech end to first audio;
  - the matcher's bench test runs in the gate.

**Phase 1: corrections that are right.** Flag `LUVANI_CORRECTION_GATE`. *Superseded by Amendment 1.*
- Demote textbook-phrasing: it is no longer "THE finding", and shows inline only for forms on an authored list.
- Add the evidence gate, plus the verifier if the bench calls for it.
- **Bench branch:** pick the cheapest configuration with correction precision ≥ 95% and false flags on correct lines ≤ 5%. If Luna at `low` meets that, ship no verifier.
- **Done when:**
  - both thresholds hold on the bench;
  - end of turn to first audio p95 moves by no more than 50 ms;
  - added cost is ≤ $0.004/min.

**Phase 2: honest strictness.** Flag `LUVANI_LEVEL_STRICTNESS`. *Superseded by Amendment 1.*
- Default strictness follows level when the learner has set none.
- A forced advance is recorded as "helped".
- The matcher requires small words and word order at rungs 3–4.
- **Bench branch:** tighten the matcher only if it accepts more than 10% of the deliberately wrong lines.
- **Done when:**
  - matcher false accepts are ≤ 5% at rungs 3–4;
  - false rejects of correct lines are ≤ 2%;
  - the brain flags ≥ 80% of wrong lines at A2 and above.

**Phase 3: hearing.** Flags `LUVANI_STT_PROVIDER` and `LUVANI_CONVO_KEYTERMS`.
- **Bench branch:** leave Flux only if a challenger beats it by ≥ 10 points of auto-fix rate or ≥ 5 points of word error rate, and has a streaming LiveKit path. With 52 lines from one speaker, smaller gaps are noise.
- Add a second transcript only if the winner still auto-fixes more than 20% of wrong lines.
- **Done when:** bench word error rate and auto-fix rate are no worse than the baseline, and lines with keyterms improve.

**Phase 4: responsiveness.** Existing flags.
- Turn `LUVANI_BRAIN_WARMUP` on.
- Pick the TTS model after the founder's blind listen.
- Use shorter waits and interruptible lines at rungs 3–4. Beginner pause floors stay, because they are pedagogy.
- **Done when:**
  - end of turn to first audio is p50 ≤ 0.9 s and p95 ≤ 1.8 s at all levels;
  - speech end to first audio is p50 ≤ 1.4 s at rungs 3–4;
  - cost is ≤ $0.048/min.
- These targets are the architect's proposal. The only baseline is F967's p95 of 3.3 s.

**Phase 5: realtime speaker prototype (candidate B). Conditional.**
- It earns a place only if Phase 4 misses its p50 after tuning, or the founder still rates the flow clunky in a blind A/B.
- It starts in the playground, with the same gate and verifier, and pre-rendered audio for exact lines.

**Before TestFlight:** at least phases 0 to 2.

### Rejected shapes
- **Swap everything to GPT-Live now (C).** Its wording isn't guaranteed, so rescues, recasts and modelled lines would lose exact delivery, and corrections decided in code would become prompt-decided. It attacks latency, the founder's third complaint, and makes the first two worse.
- **Speak's pattern now (B).** It means a second pipeline, new quotes and new failure modes before we know how big the cascade's gap is. Kept as Phase 5.
- **Prompt edits only.** The 2026-11 cooldown history in `grading.ts` shows that prompt changes don't fix what code decides.
- **Raise reasoning effort and stop.** That may be enough for corrections, and Phase 1's bench branch tests exactly this. It does nothing for mishearing or leniency.
- **Rewrite `convo.ts` into a new orchestrator.** It is 3,800 lines with tests, and no measured problem needs a rewrite.
- **Jev or the Decisions API as the live judge.** Reasons above.
- **Always run two recognisers.** That doubles STT cost for a problem the bench may show is small.

## The seam being extended
- `packages/brain/src/llm/routing.ts`: the `judge` activity gets a new `judgeType`, the way `fixLineJudge.ts` did. No new activity.
- `services/tutor-agent/src/recognitionPlan.ts`: the plan union gains providers, as `LUVANI_STT_NOVA_KINDS` already does for Nova.
- `services/tutor-agent/src/voiceConfiguration.ts`: TTS model and vendor.
- `packages/brain/src/engine/grading.ts` and `strictnessOf` in `convo.ts`: strictness policy.
- `services/tutor-agent/src/timing.ts`: stages.
- `scripts/paidQuotes.mjs`: every vendor change.
- **New:** `correctionGate.ts` (pure policy) and `evalCapture.ts`. Neither has an existing home. The gate combines STT evidence with verdicts, which no current module sees together, and nothing stores transcripts today.

## Files to touch

**Phase 0**
- `services/brain-playground/src/eval/bench/*`: land it, and add the configuration matrix and a matcher test. Owner: implementer-opus-medium.
- `services/tutor-agent/src/timing.ts`: the speech-end stage and the session summary. Owner: performance-engineer.
- `services/tutor-agent/src/evalCapture.ts` (new), wired in `convo.ts`. Owner: backend-engineer, with privacy-safety-engineer reviewing the boundary.
- `docs/changes/live-tutor-architecture.md` (new) and `docs/LIVE_VOICE.md`.

**Phase 1**
- `packages/brain/src/prompt/system.ts:153` and `grading.ts`, for textbook-phrasing. Owner: tutor-behaviour-engineer.
- `packages/brain/src/llm/correctionJudge.ts` (new), plus `client.ts`, `openaiResponses.ts` and `pricing.ts`. Owner: api-engineer.
- `services/tutor-agent/src/correctionGate.ts` (new) and `convo.ts`. Owner: backend-engineer.
- `recognitionConfidence.ts`, to expose the per-turn value. Owner: voice-platform-engineer.
- `scripts/paidQuotes.mjs` and a quote-cap migration. Owners: revenue-engineer and data-engineer.

**Phase 2**
- `packages/core/src/lessons/types.ts`, `packages/core/src/session/session.ts` and `grading.ts`. Owner: learning-science-engineer.
- `convo.ts` (`strictnessOf`). Owner: tutor-behaviour-engineer.

**Phase 3**
- `recognitionPlan.ts` and `agent.ts:297`. Owner: voice-platform-engineer.
- `scripts/paidQuotes.mjs`. Owner: revenue-engineer.

**Phase 4**
- `thinkingTime.ts`, `turnHandling.ts` and `voiceConfiguration.ts`. Owner: voice-platform-engineer.
- `convo.ts` (`turnIsUninterruptible`). Owner: backend-engineer.
- `.env.example` and the staging variables. Owner: deploy-engineer.

## Reviews and decisions

| Phase | Architect review | Founder or vendor |
|---|---|---|
| 0 | deployment-architect | 30 minutes of recording |
| 1 | database-security-architect (quote cap), backend-architect (judge ownership), voice-reliability-architect (verdict deadline) | Quote regeneration and owner-run SQL; the verifier's cost |
| 2 | none; copy goes to Impeccable and unslop before the build | The default strictness for A2 and above |
| 3 | voice-reliability-architect, database-security-architect | A new STT vendor needs privacy policy wording |
| 4 | voice-reliability-architect, deployment-architect | The blind listen; a new TTS vendor needs policy wording |
| 5 | all four | Founder go-ahead on the evidence |

## Risks
- **The bench is small:** 52 lines, one speaker, scripted, run in batch. It can only separate large differences. TestFlight capture must replace it.
- **The bench may grade itself.** If its correction judge comes from the same model family as the verifier, precision will look better than it is. A French speaker should hand-check the 52 expected fixes.
- **Failing closed can make the tutor more lenient.** A verifier that times out withholds corrections, so the capture must log how many were withheld.
- **Quotes are the hidden cost of every phase.** A flag flipped without regenerated quotes refuses paid calls on staging.
- **Asking again on a low-confidence turn** must not remark on hesitation or strand the learner. Reuse an authored line where one fits; any new copy goes to the founder round.
- **Tightening the matcher risks false rejects for beginners.** That is why it applies at rungs 3–4 only, with a 2% ceiling.
- **Open P1 entries fail the full gate.** File each phase's entries on that phase's branch when it starts.

**Could not verify:**
- the 15-component count;
- how `max_account_daily_seconds` is enforced (the orchestrator confirmed it exists at `20261004010327:88,526`);
- whether Scribe or gpt-4o-transcribe has a streaming LiveKit 1.9 path with end-of-turn;
- any market or vendor claim;
- whether the gate runs the brain-playground suites;
- what "F11 free memory" refers to. It is a learner-pull decision (learner-pull.md), not ledger F11.

## Ledger entries (file per phase, on that phase's branch)
F1332 to F1344 are numbered from the highest entry on origin/main, F1331. Rows F1336 to F1342 are amended, and F1347 to F1350 added, by Amendment 1.

| Entry | Severity | Where | Note | Verified by |
|---|---|---|---|---|
| **F1332** The bench cannot compare three brain configurations (retitled 2026-11-29; the numbers moved to F1345) | P1 | `services/brain-playground/src/eval/bench/run.ts:1` | Phase 0 | `the bench report names the model and effort for each of its three brain configurations` |
| **F1333** The matcher's false accepts are not checked by the gate | P1 | `packages/core/src/lessons/types.ts:135` | Phase 0 | `the matcher's false-accept rate on the bench's wrong lines stays at or under the pinned ceiling` |
| **F1334** A session does not report learner-stop to first audio | P1 | `services/tutor-agent/src/timing.ts:22` | Phase 0 | `a session's latency summary gives p50 and p95 from speech end to first audio` |
| **F1335** No turn record exists to replay a session for evaluation | P2 | `services/tutor-agent/src/convo.ts:3151` | Phase 0. Dev-only; refuses production and any path inside a checkout | `eval capture refuses to run in production or write inside a checkout` |
| **F1336** The prompt pushes colloquial rewrites of correct French as the product's main finding | P1 | `packages/brain/src/prompt/system.ts:153` | Phase 1 | `a textbook-phrasing finding outside the authored list is never shown inline` |
| **F1337** A correction is shown without evidence that the learner said the quoted words | P1 | `services/tutor-agent/src/convo.ts:3151` | Phase 1 | `a finding from a low-confidence turn is not shown or spoken`; `a finding whose quote is not in the transcript is not shown or spoken` |
| **F1338** Nothing checks a correction's French before the learner hears it | P1 | `packages/brain/src/llm/fixLineJudge.ts:1` | Phase 1, built only if the bench requires it | `a correction the verifier rejects or does not answer in time is never spoken`; `the verifier does not delay the scene reply's first audio` |
| **F1339** Conversation quotes have no room for a verifier and keyterms | P1 | `scripts/paidQuotes.mjs:293` | Phase 1, together with F989 | `a conversation quote with the verifier and keyterm components is valid` |
| **F1340** Strictness is the same at A0 and B1 unless the learner finds a hidden setting | P1 | `services/tutor-agent/src/convo.ts:425` | Phase 2 | `a learner with no stored strictness gets the default for their level` |
| **F1341** A beat advanced after three tries is recorded like one the learner got right | P2 | `packages/core/src/session/session.ts:335` | Phase 2 | `a forced advance is recorded as helped, not as achieved` |
| **F1342** The matcher ignores small words and word order at every rung | P2 | `packages/core/src/lessons/types.ts:135` | Phase 2, only if the bench shows more than 10% false accepts | `at rungs 3 and 4 a line with a missing article or swapped order is not accepted, and at rungs 1 and 2 it still is` |
| **F1343** The recogniser cannot be changed without editing code | P2 | `services/tutor-agent/src/recognitionPlan.ts:7` | Phase 3 | `the recognition plan returns the provider the flag names and Flux when it is unset or unknown` |
| **F1344** Fluent learners wait as long as the pipeline allows and cannot interrupt modelled lines | P2 | `services/tutor-agent/src/thinkingTime.ts:28` | Phase 4 | `a session starting at rung 3 or 4 opens with the shorter wait and interruptible tutor lines` |
| **F1345** The founder's baseline bench numbers are not recorded | P2 | `docs/changes/accuracy-bench.md:1` | Split from F1332. Phase 1 waits on it | `the accuracy bench baseline table is filled in from the founder's recordings` |
| **F1346** No staging session has logged the session latency line yet | P2 | `services/tutor-agent/src/agent.ts:642` | Phase 0 canary after landing; needs `LUVANI_REPLY_FIRST_FRAME_TIMING=1` on staging. Phase 1 waits on it | `a staging session's latency line is recorded in docs/changes/accuracy-bench.md` |

## Out of scope
- **Billing:** unlimited plans, fair use, the REV-001 reversal, and any other billing change. That gets its own contract.
- **Other learner features:** free-tier memory, recall phase 2, T2.2 homework, spoken placement, B1/B2 scenes. Each gets its own contract.
- **Screens:** any screen or layout work, including the in-session "correct me more" control and the "Not what I said" button. These are built inside the redesign's stages.
- **Learner data in production:** capturing transcripts or audio, its consent UI, and its policy wording.
- **Unbuilt tutor features:**
  - pronunciation scoring;
  - live checks of the tutor's own scene line;
  - the Phase 5 prototype before its condition is met.
- **Existing code:**
  - rewriting `convo.ts`;
  - the open matcher items F1199, F1220, F1218 and F1262;
  - Jev: no changes to `JEV_PASS` and no switching it on in production.
- **The PRODUCT.md audience revision.**

## Phase 0 push-check log (2026-11-30)
- **Reviews:**
  - push-reviewer backend and tests slices, plus `/code-review` at high effort: all confirmed findings fixed in 5087b0e0 and 70d26caa, each test first.
  - `/security-review`: no findings.
- **Left as written-up limits** (dev-only, low, no correctness impact):
  - The capture's confidence list can include segments the SDK heard over a non-interruptible tutor line. They can't be told apart, so they land in the next spoken turn (documented on `EvalTurnRecord`).
  - Capture records are written before first audio, so `firstAudio` is usually absent.
  - `onExit` skips the capture flush if `finish()` throws, and the 1 s flush bound can drop tail lines on a slow disk.
  - The F1332 test pins the report layout and `configMetas`. The live routing wiring is proven by the smoke run, not by a unit test.
- **Red GitHub gate, fixed after the push:** GitHub's Linux runner skipped the macOS-only case-folding test in `evalCapture.test.ts`, and the gate fails any skipped test. `insideAny` now takes the platform, so the test checks darwin and linux on every runner with no skip.

## Phase 2 round log (2026-11-30)
- **Builders, medium effort:**
  - learning-science-engineer: the strict matcher option in core, and with-help in `missionTasksFor`. A5 proved false, so with-help is an in-memory `helpedBeatIds` with no pack key.
  - backend-engineer: the flag wired into the voice lesson in `agent.ts` and `tutor.ts`.
  - implementer-opus-medium: strict ceiling in the bench matcher test.
  - deploy-engineer: `.env.example`.
- **work-judge (Fable 5.2, medium): SHIP in round 1.**
  - 2 of 35 meets the approved bar. The two lines are v02 (typo route) and e04 (content route).
  - "No small words added" is needed for that bar: f02, f03 and f06 are wrong only by an added small word.
  - `helpedBeatIds` adds no pack key, and the guard path need not revert it.
  - Older app readers ignore the new optional `state`.
- **Gate:** 8,188 tests, green apart from F1342 before the tick. One token-server timing test failed once under load. It is untouched by this diff, passed 3 of 3 alone and passed on the judge's rerun.
- **Filed:**
  - F1340 (not built, by the founder's answer);
  - F1351 (the app's on-device lesson screen is not wired);
  - F1352 (the recogniser-suspect tag, with phase 1).
- **Ticked:** F1341, F1342.

## Phase 2 push-check log (2026-11-30)
- **Browser** (`dev:canvas-free`, Playwright, 375 and 320, light and dark): home, the plans wall, mission entry, a drill and its end card, the conversations list, and the Recap (screen-preview build, no token server). No console errors and no failed requests.
  - The live room was not captured: opening it joins a real LiveKit room (F1353), so the pass stopped before a staging session could start.
  - The lesson screen (`SessionScreen`) is unrouted on web.
- **Reviews:**
  - **push-reviewer backend:** 1 low (a finished beat re-tagged with-help after the mission), fixed test-first in c07c4ab7. It was the same as a `/code-review` nit.
  - **push-reviewer tests:** 2 medium, mutation-proven (strict near misses on controls were not counted; no test of achieved over with-help), plus 1 low (the run-together near miss). All fixed in a1a1b0e2, each seen failing under its mutation.
  - **push-reviewer frontend:** 1 low (doc comment order), fixed in faa57fe8.
  - **`/code-review` high:** 4 nits. 1 fixed, 2 by design, 1 left (the source-regex check of the flag wiring).
- **Impeccable: ship.** No slop in this diff, and 3 new proposals queued. Disclosed gap: the room's near-miss feedback was not seen on this branch.
- **unslop: pass.** No slop, and 2 proposals queued.
- **`/security-review`:** no findings.
- **Left as written-up limits** (pre-existing, outside this diff):
  - The Recap preview fixture pairs an independent finish with an open goal (`apps/mobile/src/dev/recapFixtures.ts:46-47`), so review captures show "Earned on your own" beside "Ask for the bill" unticked. The production path cannot do this (`packages/core/src/canDoEvidence.ts:37`).
  - At 320: the mascot overlaps the "Order at a café" title on mission entry; the drill feedback sheet covers the second option; the home "Practise twice today" row sits under the tab bar.
  - The drill web URL shows `node=[object Object]`.
  - Recap and mission-entry eyebrows remain until their redesign (DESIGN.md:1027).


## Phase 1 round log (2026-11-30)
- **Round 1, REVISE.** Exact words, true controls with any finding 5/48 against at most 2: all off-list textbook-phrasing held for the recap, two the wrong way round (c15 "J'sais pas" to "Je sais pas"). The founder chose option A (withhold off-list notes, R4, F1354) and accepted the 19 suggested labels. Also fixed: R3 says "not measured" without saved words (F1355), and the tone check no longer reads "particulier" as "articulez" (F1356). Filed F1357 and F1358.
- **Round 2, REVISE.** Ask-again tone 2 of 29 over Flux ("On reprend tranquillement", "Prenez votre temps"). Fixed by a gated sceneReply sentence and a code backstop that swaps in the authored carry-on line (F1359).
- **Round 3, SHIP** at a6d55430. Three pooled runs, `--labels`: exact words controls 0/48, x01 recast 3/3, wrong lines flagged 98/105, shown findings right 98% (99/101; 95.2% at worst with 3 unlabelled); over Flux transcripts inline on controls 5/48, flagged where Flux kept the mistake 27/30, stored on controls 22/48; ask-again tone 0 of 30, backstop replaced 0; added cost $0. Filed F1360.
- **Still open:** the latency bar until F1346 logs a staging line; R3 (F1350) until the founder's 24 recordings; F1369 (P2, a turn with one finding withheld and another kept still writes every error pattern).
- **Follow-ups landed** in PR #65 (34fb5662, 2026-12-01), behind the flag: F1357 (no error pattern from a blocked or fully withheld turn), F1358 (the gate's rescue drops no second rung, counts no rescue and spends no attempt), F1360 (an early-spoken ask-again never shows the carry-on line's English).

## Phase 1 push-check log (2026-11-30)
- **Scope:** backend and bench only (services/tutor-agent, packages/brain, services/brain-playground); no apps/mobile or packages/core file, so Impeccable and unslop are n/a. The app imports @luvani/brain, so a frontend reviewer checked the brain surface: the app path is untouched.
- **Backend smoke:** suites in the gate, and the bench ran the gate code end to end against the real brain. The tutor agent was not booted locally, because it registers with the real LiveKit project.
- **Reviews:** push-reviewer backend, none above low (the ask-again mark is never cleared on a beat, as the spec says); tests, three low gaps (no test across two beats, none for a forced advance after a clean turn, the flag at the frame, curate, extract and drills calls); `/code-review` high, five nits (early speech skipped for ordinary replies with a tone word, onSpokenList matching pair halves anywhere, recogniserSuspect set with the gate off, a possible double conduct log line in the F1360 case, and the cross-beat test gap). None is above low, so none was looped on; all are behind the flag.
