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
  [--only c01,g01] [--providers flux,nova3-fr,nova3-multi,gpt4o,scribe]
```

`tutor-agent/.env` holds the Deepgram, OpenAI and ElevenLabs keys. A provider whose key
is missing is skipped. `OPENAI_LIVE_MODEL` and `BRAIN_EFFORT` are honoured, so the same
run can be repeated with a stronger grader; the report header names the model and
effort that answered. Output: `<dir>/report.md` and `<dir>/results.json`.

## Data boundary

The recordings are the founder's own voice, recorded with consent for this test. Audio,
transcripts and reports stay outside the repo (both commands refuse a `--dir` inside any
Luvani checkout). The audio goes only to Deepgram (with `mip_opt_out=true`), OpenAI and
ElevenLabs for this test; transcripts go to OpenAI for the brain and judge calls. Delete
the recordings folder when the bench work is done.

## Cost

About 1 cent per 3 lines, measured on the smoke run; a full 52-line run is roughly
10 to 15 cents (STT list prices plus the brain and judge calls).
