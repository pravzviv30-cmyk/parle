# Accuracy bench (step 0, dev tooling)

Measures the live tutor on the founder's own recorded voice: what five recognisers hear,
whether they keep or silently fix the learner's mistake, whether the lesson matcher
accepts a wrong line, and whether the live brain turn (production routing, `balanced`)
flags the mistake and offers a correct fix. Production code is unchanged.

Code: `services/brain-playground/src/eval/bench/` (line set `lines.json`, 52 lines).

## Commands (from `services/brain-playground`)

```
npm run bench:record -- --dir ~/Developer/StartUps/luvani-bench/recordings [--redo <id>]
npm run bench:run -- --dir ~/Developer/StartUps/luvani-bench/recordings \
  --env ~/Developer/StartUps/Luvani/services/tutor-agent/.env \
  [--only c01,g01] [--providers flux,nova3-fr,nova3-multi,gpt4o,scribe] \
  [--configs live,luna-low,talker+verifier]
```

`tutor-agent/.env` holds the Deepgram, OpenAI and ElevenLabs keys. A provider whose key
is missing is skipped. `OPENAI_LIVE_MODEL` and `BRAIN_EFFORT` are honoured, so the same
run can be repeated with a stronger grader; the report header names the model and
effort that answered. Output: `<dir>/report.md` and `<dir>/results.json`.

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
`said` text. Today it accepts 17 of the 35 wrong lines and rejects none of the 17
controls (control, control-colloquial, control-english-mix). 17 is pinned as a ceiling;
Phase 2 lowers it.

## Data boundary

- **Basis:** the recordings are the founder's own voice, recorded with the founder's own
  consent for this test. No learner data is used.
- **Vendors:** the audio goes to Deepgram (with `mip_opt_out=true`), OpenAI
  (gpt-4o-transcribe) and ElevenLabs (Scribe). The line text and transcripts go to OpenAI
  for the brain, verifier and judge calls. Nothing else receives them.
- **Where outputs live:** the WAVs, `report.md` and `results.json` stay in the `--dir`
  folder outside the repo; both commands refuse a `--dir` inside any Luvani checkout. A
  failed vendor call records only the provider and HTTP status, never the response body.
- **Deletion:** after the run, delete the recordings and outputs by hand, for example
  `rm -r ~/Developer/StartUps/luvani-bench` (or the `--dir` you used), once the numbers
  are copied into this doc.

## Cost

With all three configurations, about 2 cents per 3 lines, measured on the smoke run
(2026-11-29: STT $0.003, LLM $0.019); a full 52-line run is roughly 25 to 40 cents.
