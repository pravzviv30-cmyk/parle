# Live tutor architecture (contract)

- **Written:** 2026-11-29 by design-architect (Fable 5.2, medium), read-only, from origin/main 0d2bd87e.
- **Status:** APPROVED by the founder on 2026-11-29 ("start phase 0"). Phase 0 is being built on `claude/accuracy-bench`.
- **Founder conditions (2026-11-29):**
  - **Check in before any API change.** No phase changes a live vendor or model (STT, LLM, TTS or realtime) until the founder has seen the numbers and said yes. That covers phase 1's verifier, phase 3's recogniser, phase 4's voice and phase 5.
  - **Phase 1 waits on F1345 and F1346.** It does not start until both are closed: F1345 is the baseline bench numbers from the founder's recordings, and F1346 is the first staging latency line.

## Findings that change the brief
- **Jev cannot be the live judge today.** `packages/brain/src/llm/factory.ts:79` disables Jev when `NODE_ENV=production`. Both in-session Jev readers (`canDoEvidence.ts`, `correctionReason.ts`) are inert because no calibration on real French is approved.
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

**Phase 1: corrections that are right.** Flag `LUVANI_CORRECTION_GATE`.
- Demote textbook-phrasing: it is no longer "THE finding", and shows inline only for forms on an authored list.
- Add the evidence gate, plus the verifier if the bench calls for it.
- **Bench branch:** pick the cheapest configuration with correction precision ≥ 95% and false flags on correct lines ≤ 5%. If Luna at `low` meets that, ship no verifier.
- **Done when:**
  - both thresholds hold on the bench;
  - end of turn to first audio p95 moves by no more than 50 ms;
  - added cost is ≤ $0.004/min.

**Phase 2: honest strictness.** Flag `LUVANI_LEVEL_STRICTNESS`.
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
F1332 to F1344 are numbered from the highest entry on origin/main, F1331.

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
