# Accuracy bench (step 0, dev tooling)

Measures the live tutor on the founder's own recorded voice: what each recogniser hears,
whether they keep or silently fix the learner's mistake, whether the lesson matcher
accepts a wrong line, and whether the live brain turn (production routing, `balanced`)
flags the mistake and offers a correct fix. Production code is unchanged.

Code: `services/brain-playground/src/eval/bench/` (line set `lines.json`, 52 lines).

## Commands (from `services/brain-playground`)

```
npm run bench:record -- --dir ~/Developer/StartUps/luvani-bench/recordings [--redo <id>]
npm run bench:run -- --dir ~/Developer/StartUps/luvani-bench/recordings \
  --env ~/Developer/StartUps/Luvani/services/tutor-agent/.env \
  [--only c01,g01] [--providers flux,nova3-fr,nova3-fr-stream,nova3-multi,gpt4o,scribe,scribe-stream] \
  [--configs live,luna-low,talker+verifier,gate]
npm run bench:run -- --dir <out dir> --env <file> --from-results <results.json> --brain-sources flux,scribe-stream \
  [--repeat 3] [--labels <label file outside the repo>]
```

`--from-results <file>` reruns the brain configurations over a previous run's saved
transcripts, with no audio and no STT calls (use a different `--dir` from the file's own).
`--brain-sources` (default `oracle,flux`) picks which transcripts feed the brain: `oracle`
or any provider in the saved run. A recordings folder may hold only some of the lines;
the bench runs the ones it finds.

**Phase 1 (Amendment 1).**
- **`gate`** is the phase 1 configuration: live's model on the correction-gate prompt
  (`buildSystemBlocks(persona, { correctionGate: true })`), then `gateCorrections` (R1, R2, and R4, which withholds an off-list
  textbook-phrasing finding, F1354), then `splitCoach` with `{ correctionGate: true }` for inline against recap.
- **`--repeat n`** (needs `--from-results`) runs the brain n times. The "Done-when bars"
  section pools every run: exact-words and Flux rows, the ask-again tone check (must be 0),
  and the R3 floor over Flux words (saved with their confidence since F1349).
- **The ask-again tone check counts what the learner hears.** As in `gateTurn` (F1359), an
  ask-again reply that fails `asksToRepeat` (one pattern, exported from `correctionGate.ts`)
  is stored as the carry-on line. The section adds `Model replies replaced by the code
  backstop: n of N`, so the prompt's own rate stays visible.
- **Precision** is scored in code first: a finding on the line's error span is right when
  its better contains the authored fix. Everything else comes from `--labels`, a JSON list
  of `{ "id", "quote", "better", "label" }` with label `right`, `wrong` or `pointless`.
  Unlabelled findings are listed in the report and written to `<dir>/labels-todo.json`
  (the given labels plus the open ones, label empty), ready to fill and pass back as
  `--labels`. Terra, now given the quote, is printed beside each as advisory only.
- **Over a recogniser**, a wrong line counts as flagged only where that transcript kept
  the mistake, and x01 (English mixed in) expects a recast and is never a false flag.

`tutor-agent/.env` holds the Deepgram, OpenAI and ElevenLabs keys. A provider whose key
is missing is skipped. `OPENAI_LIVE_MODEL` and `BRAIN_EFFORT` are honoured, so the same
run can be repeated with a stronger grader; the report header names the model and
effort that answered. Output: `<dir>/report.md` and `<dir>/results.json`.

Flux, `nova3-fr-stream` and `scribe-stream` are streamed the same way (`sendPaced` in
`stt.ts`): the line plus 4 s of silence, in 80 ms frames at twice real time.
`nova3-fr-stream` is production's Nova-3 path (Deepgram v1 websocket, the LiveKit plugin's
defaults). `scribe-stream` is `scribe_v2_realtime` with a manual commit at the end, as the
LiveKit ElevenLabs plugin opens it. `nova3-fr`, `nova3-multi`, `gpt4o` and `scribe` are
batch calls on the whole file.

## Brain configurations (F1332)

The brain part runs in up to three configurations (`--configs`, default all three),
reported side by side in `configs.ts`:

- **live:** today's production turn, `gpt-6-luna` at `none`.
- **luna-low:** the same model at `low`, set through explicit routing (no production change).
- **talker+verifier:** live's findings, each kept only if a bench-only verifier call on
  `gpt-5.6-terra` at `low` accepts its `better` as correct, natural French that fixes the
  learner's actual mistake. A verifier error withholds the finding. The production
  verifier is Phase 1.

Per configuration and source (oracle text, Flux transcript) the table gives error-flag
rate on wrong lines, false flags on controls, inline and recap counts, withheld findings,
correction precision and cost per line (both sources) with the added cost over live. Each
row and `results.json` `configs` entry names the model the API stamped on the usage and
the effort sent. Correction precision is the share of shown findings whose `better` the
terra judge accepts. It is advisory: the judge and the verifier share a model.

## Matcher ceiling in the gate (F1333)

`matcher.test.ts` runs core's `matchAcceptable` (acceptable = [target]) on every line's
`said` text, once lenient (rungs 1 and 2) and once with `{ strict: true }` (rungs 3 and 4,
which require the small words and word order). Lenient accepts 17 of the 35 wrong lines;
strict accepts 2 (v02 via typo, e04 via content). Both accept all 17 controls outright
(control, control-colloquial, control-english-mix); under strict a control that came back
`near` would hold the learner's rung, so it counts as a false reject. Both counts are pinned as ceilings
(17 lenient, 2 strict) and may not rise (F1333, F1342). The two phase 1 gender lines (g07, g08) raise the lenient count to 19 of 37 and leave the strict count at 2.

**Phase 2 manual bars (2026-11-30, Amendment 1).**
- **Strict over recogniser transcripts.** The saved control transcripts were run through both matchers: the baseline's five recognisers and the streaming rerun's three. No control that the lenient matcher accepts or near-misses becomes `none` under strict, 0 in all eight sets. That holds by construction: a strict-only miss sets the near score (`packages/core/src/lessons/types.ts:256`).
  - **The cost** is correct lines that drop from accepted to near, which grade partial and hold the rung. Over Flux that was 2 of 17 in both runs (c03, x01). Other recognisers had 0 to 2.
  - **Watch it** once `LUVANI_LEVEL_STRICTNESS` is on over real speech: correct but elaborated or stuttered answers at rungs 3 and 4 go partial.
- **Brain at A2 and above** (at least 68 of 84 wrong lines flagged on exact words, over three runs). Not rerun: phase 2 changed no brain judging. F1340 is not built (the founder chose Balanced at every level), and the `conversation.ts` change only records with-help. The baseline of 26 of 28 in both runs stands.

## Data boundary

- **Basis:** the recordings are the founder's own voice, recorded with the founder's own
  consent for this test. No learner data is used.
- **Vendors:** the audio goes to Deepgram (with `mip_opt_out=true`), OpenAI
  (gpt-4o-transcribe) and ElevenLabs (Scribe, batch and realtime). The line text and
  transcripts go to OpenAI for the brain, verifier and judge calls. Nothing else
  receives them.
- **Where outputs live:** the WAVs, `report.md` and `results.json` stay in the `--dir`
  folder outside the repo; both commands refuse a `--dir` inside any Luvani checkout. A
  failed vendor call records only the provider and HTTP status, never the response body.
- **Deletion:** after the run, delete the recordings and outputs by hand, for example
  `rm -r ~/Developer/StartUps/luvani-bench` (or the `--dir` you used), once the numbers
  are copied into this doc.

## Cost

With all three configurations, about 2 cents per 3 lines, measured on the smoke run
(2026-11-29: STT $0.003, LLM $0.019); a full 52-line run is roughly 25 to 40 cents.

## Baseline (founder's recordings, 2026-11-30, F1345)

52 lines (35 error, 17 control), one speaker (the founder), 16 kHz mono, 180 s of audio.
All five recognisers and all three brain configurations. Cost: STT ~$0.09 (list prices),
LLM ~$0.40. Flux ran streaming; the other four ran batch, which favours them (see the
streaming rerun below).

**Recognisers.** Mean word error rate (WER), with accents ignored and strict. Kept, fixed
and lost count the 35 deliberate errors: kept means the transcript still carries the
mistake, so the tutor can catch it. Fixed means the recogniser silently corrected it.
Lost means the span came out garbled.

| provider | WER (no accents) | WER (strict) | kept | fixed | lost |
|---|---|---|---|---|---|
| flux | 0.468 | 0.475 | 10 | 4 | 21 |
| nova3-fr | 0.347 | 0.354 | 11 | 4 | 20 |
| nova3-multi | 0.516 | 0.521 | 7 | 4 | 24 |
| gpt4o | 0.413 | 0.425 | 12 | 3 | 20 |
| scribe | 0.267 | 0.272 | 13 | 6 | 16 |

All five heard c05 as "ta amie", so that line was probably misread when recorded.

**Lesson matcher** (acceptable = [target]): on the exact words it false-accepts 49%
(17/35) of wrong lines and false-rejects none of the 17 controls. Over Flux's transcripts
it false-rejects 76% (13/17) of correct lines.

**Brain.** Correction precision is advisory (the terra judge shares a model family with
the verifier).

| config | source | error flagged | false flag on controls | correction precision | $/line |
|---|---|---|---|---|---|
| live | oracle | 94% (33/35) | 6% (1/17) | 67% (24/36) | $0.0007 |
| live | flux | 49% (17/35) | 65% (11/17) | 44% (20/45) | $0.0007 |
| luna-low | oracle | 94% (33/35) | 12% (2/17) | 74% (26/35) | $0.0010 |
| luna-low | flux | 40% (14/35) | 53% (9/17) | 45% (15/33) | $0.0010 |
| talker+verifier | oracle | 83% (29/35) | 6% (1/17) | 70% (21/30) | $0.0039 |
| talker+verifier | flux | 31% (11/35) | 35% (6/17) | 58% (15/26) | $0.0039 |

**Against the contract's bench branches** (`live-tutor-architecture.md`):

- **Phase 1:** no configuration reaches precision ≥ 95% with false flags ≤ 5%, and more
  effort does not get there.
- **Phase 2:** the matcher false-accepts more than 10% of wrong lines, so it is tightened
  (F1342).
- **Diagnosis:** most of "the tutor says wrong things" is mishearing. On the exact words
  the live brain flags 94% of errors with 6% false flags. Over Flux it false-flags 11 of
  17 correct lines.


## Streaming rerun (2026-11-30)

Same 52 recordings, with Nova-3 fr and Scribe streamed exactly like Flux (see Commands).
Live brain configuration only. Cost per run: STT ~$0.07, LLM ~$0.13.

A first run lost 10 Scribe lines: ElevenLabs drops the socket (1006) after it sends the
committed transcript, and the bench then threw the transcript away. The bench now settles
on the committed transcript (`stt.test.ts`), and the second run, below, had no errors.
Flux gave the same numbers in the baseline and both reruns, and Nova-3 fr streaming gave
the same numbers in both reruns.

| provider | WER (no accents) | WER on correct lines | WER on wrong lines | kept | fixed | lost |
|---|---|---|---|---|---|---|
| flux (live) | 0.468 | 0.528 | 0.440 | 10 | 4 | 21 |
| nova3-fr-stream | 0.422 | 0.418 | 0.424 | 9 | 4 | 22 |
| scribe-stream (`scribe_v2_realtime`) | 0.407 | 0.306 | 0.456 | 9 | 5 | 21 |

- **Batch overstated both challengers.** Streaming costs Nova-3 fr 7.5 WER points
  (0.347 batch) and Scribe 14 (0.267 batch).
- **Phase 3 bench branch** (leave Flux only if a challenger beats it by ≥ 10 points of
  auto-fix rate or ≥ 5 points of WER, and has a streaming LiveKit path):
  - Nova-3 fr streaming does not pass: 4.6 WER points, same auto-fix rate (4 of 35).
  - Scribe realtime passes narrowly: 6.1 WER points. Its auto-fix rate is 3 points
    worse (5 of 35 against 4). `@livekit/agents-plugin-elevenlabs` 1.9.0, already
    installed, streams `scribe_v2_realtime` in Node.
  - Flux auto-fixes 11% of wrong lines, under the 20% that would call for a second
    transcript.
- **Where Scribe's gain lands:** all of it is on correct lines (0.306 against 0.528). On
  lines with a mistake it is no better than Flux. Correct lines are where the tutor
  wrongly corrected the founder (65% over Flux), so Scribe may cut false corrections. The
  next section measures the brain over Scribe's transcripts: it does not cut them.
- **Brain run to run:** over the exact words, live false-flagged 3 of 17 controls here
  and 1 of 17 in the baseline. Over Flux it flagged 46% of wrong lines and false-flagged
  53% of controls, against 49% and 65% in the baseline. A few lines of difference is
  noise at this size.

**Recommendation (no change made):** keep Flux live for now. Before any switch, measure
the brain over Scribe realtime's transcripts (saved text, no audio needed). Then, with the
founder's yes, run a live trial behind `LUVANI_STT_PROVIDER`. Scribe has no end-of-turn
model like Flux's, so the trial must also check turn-taking and latency. The recordings
were deleted after this rerun, as the founder asked. Phase 3's keyterm check will need new
recordings.

## Brain over Scribe realtime (2026-11-30)

The three brain configurations over the streaming rerun's saved Flux and `scribe-stream`
transcripts (`--from-results`, no audio). Run twice, because the brain varies run to run.
Cost: LLM ~$0.85 for both runs, no STT.

| config | source | error flagged (run 1, run 2) | false flag on controls | inline | recap | withheld | correction precision (advisory) |
|---|---|---|---|---|---|---|---|
| live | flux | 18/35, 16/35 | 11/17, 10/17 | 18, 21 | 25, 27 | 0, 0 | 42%, 25% |
| live | scribe-stream | 17/35, 16/35 | 11/17, 10/17 | 18, 16 | 19, 20 | 0, 0 | 32%, 39% |
| luna-low | flux | 16/35, 17/35 | 10/17, 9/17 | 8, 10 | 28, 24 | 0, 0 | 47%, 35% |
| luna-low | scribe-stream | 13/35, 15/35 | 8/17, 8/17 | 8, 8 | 16, 18 | 0, 0 | 38%, 42% |
| talker+verifier | flux | 10/35, 9/35 | 6/17, 6/17 | 6, 9 | 17, 19 | 20, 20 | 52%, 25% |
| talker+verifier | scribe-stream | 14/35, 11/35 | 6/17, 5/17 | 10, 8 | 14, 13 | 13, 15 | 42%, 43% |

- **No real change.** Over Scribe, live flags the same share of mistakes (33 of 70 against
  34 of 70 over both runs) and false-flags exactly as many correct lines (21 of 34 both
  ways). luna-low catches a few fewer and talker+verifier a few more, which at 35 lines is noise.
- **Why Scribe's cleaner transcripts do not help.** On correct lines it hears fully, the
  false correction goes away (c02, c08). On lines it half hears, it writes fluent but
  wrong French ("J'avais 11 ans", "je lui ai parlé en soi"), and the brain corrects that
  instead (c04, c14). The false flags move to other lines rather than going away.
- **Scribe hides some mistakes.** It turns "un baguette" into "une baguette" (g01) and "je
  habite" into "j'habite" (e04), so the brain cannot flag them. Over Flux, live caught both
  in both runs.
- **Fewer corrections shown.** Over Scribe, live shows about a fifth fewer corrections (73
  against 91 over both runs), mostly from the recap. Precision moves both ways between
  runs, so it shows no clear gain.
- **Confidence (saved data, no new calls).** Flux's word confidence barely separates
  misheard lines from clean ones (mean 0.885 against 0.942, ranges overlapping), and Scribe
  realtime reports none. Nova-3 fr streaming separates them better (0.757 against 0.885).

**Recommendation (no change made):** keep Flux. A live Scribe trial is not worth it for
accuracy: the tutor grades no better over Scribe, it hides some mistakes Flux keeps, and
it would give up Flux's end-of-turn model. The gap is still hearing (94% of mistakes
flagged over the exact words, about half over either recogniser), but a different
recogniser does not close it. Holding back corrections on lines the tutor may have
misheard (phase 1 and 2) is the likelier lever.

## Phase 1 (gate config, 2026-11-30)

The `gate` configuration over the baseline's saved exact words and Flux transcripts
(`--from-results`, no audio), three pooled brain runs, with the founder's 19 labels
(`--labels`). g07 and g08 have no recordings yet, so the counts cover the baseline's 35
wrong lines and 16 true controls. Cost: LLM ~$0.27 for both sources, no STT. The work-judge
said SHIP on this run (round 3), and the gate landed in PR #64 with `LUVANI_CORRECTION_GATE`
off.

| bar | source | threshold | gate (3 runs) |
|---|---|---|---|
| True controls (x01 apart) with any finding | exact words | at most 2 of 48 | 0/48 |
| x01 gets an english-to-french recast | exact words | 3 of 3 | 3/3 |
| Wrong lines flagged | exact words | at least 95 of 105 | 98/105 |
| Shown findings that are right | exact words | at least 95% | 98% (99/101); 95.2% if the 3 unlabelled are wrong |
| True controls with an inline correction | Flux | at most 6 of 48 | 5/48 |
| Flagged where Flux kept the mistake | Flux | at least 24 of 30 | 27/30 |
| Controls with any stored finding | Flux | reported | 22/48 |
| Ask-again replies asking for a repeat, volume or pace | both | 0 | 0 of 30 (code backstop replaced 0) |
| Added cost over live | both | at most $0.004/min | $0.0000 per line |
| End of turn to first audio, p95 | staging | moves by at most 50 ms | open until F1346 |

- **Withheld by the gate:** 13 findings over exact words and 31 over Flux, across the three runs.
- **Three findings still need the founder's label** (w02, w06, x02). They cannot fail the bar.
- **R3 was not measured.** The baseline transcripts carry no per-word Flux confidence, so
  R3 waits on the founder's 24 new recordings (F1350).
