# The live path

## Recognition confidence (Report 2, item 35)

Both live agents wrap the public default `sttNode` event stream. Each provider
`FINAL_TRANSCRIPT` contributes the first alternative's confidence only when it
is a finite number from zero through one. Missing or invalid values contribute
to an unavailable count, never a zero. Numeric-only `[luvani:recognition]` lines
report final segment counts and the last value; counts reset per STT stream.
Segments can be parts of one utterance and are not completed learner turns.
No words, audio or identity are retained for this observation. Sink exceptions
cannot interrupt the event stream. No confidence grade or threshold is applied.
These numbers do not prove correct French recognition. The founder approved automatic TTS language detection after Alexandre time/money
A/B listening, then heard all six refreshed bilingual chooser clips. Live requests
omit `language_code`; live/saved cache identities change. Frozen French-only daily
and onboarding batches retain `fr`. This does not prove all voices normalize every
English number correctly.

Since VOICE-023 (2026-11-07) Deepgram Flux `flux-general-multi` with French and English
hints is the recogniser for every session kind: lessons, the guest scene, the mission
scene and the conversation (see "English answers and the recogniser" below). The knob
`LUVANI_STT_NOVA_KINDS` (a comma list of `lesson`, `scene`, `convo`) puts a kind back on
nova-3 as it was before. The old `LUVANI_CONVO_ASR_EXPERIMENT` flag is gone. Flux does not
enable eager model generation. Synthetic prerecorded and actual SDK streaming probes found
high-confidence errors in both candidates, so consenting beginner, interruption, room and
end-to-end timing QA stay open (F695). It adds no grade, confidence threshold, saved
transcript or recipient.

Current-scene recognition repair uses only the current support line and reply
options. Conservative sound-fold matches and the observed “sur place” confusion family
can replace a recognizer spelling error; an
ambiguous match, changed negation/quantity, unrelated speech, typed answer or
pre-scene topic remains untouched. The same interpreted text reaches the brain
and final transcript, whose caption says “Interpreted from your speech”. This is
an interpretation, never an audio pronunciation score or automatic lesson pass.
On nova-3, phase changes restart the active recognizer through the public Agent API;
a failed update reports a typing recovery message. On Flux the phase switch is skipped:
the hints stay French and English for the whole session. The direct conversation path also receives a bounded current-turn keyterm
list through the active session’s public update seam, on nova-3 and off the paid proxy only. Scripted lessons and the guest scene
(VOICE-017) get one fixed keyterm list, `lessonKeyterms(lesson)` from core, set when the recognizer is built (as Flux `keyterm`
values by default, as nova-3 keyterms for a kind the knob puts back), on and off the proxy alike. Every target's full line comes first (a trailing `?` stripped), then short forms and acceptable options,
never the lowercase `accepts`, within 16 phrases and 400 bytes. It is never changed mid-session, because each change reopens
the socket and under the proxy each socket is admitted as a full session of audio. The conversation gets none.
The paid proxy accepts repeated `keyterm` parameters with `model=nova-3` on `/v1/listen` and with `model=flux-general-multi`
on `/v2/listen` (1 to 16 values, each 1 to 100 characters
with no control characters or `;`, 400 UTF-8 bytes in total) and forwards the re-encoded query it hashed, never the raw text. The quote identity carries the marker `keyterm: 'prompted'`
instead of the values, and a stream without keyterms has exactly its old identity. If the quote has no keyterm component,
the gate refuses with `quote-mismatch` before any claim, and the proxy admits the plain stream and forwards it with every
keyterm removed. It logs `[luvani] keyterms: prompted` or `[luvani] keyterms: stripped` once per connection, with no values.
`keytermSttConfigurationSha256(baseQuery, path)` in `paidVoiceProxy.ts` prints the component hash; the path is
`/v2/listen` for Flux.
Repair still runs after recognition without another model request.

What happens between a learner tapping "start" and a tutor answering them, and
where every part of it can go wrong.

Four processes have to be running for any of this to happen. `npm run dev`
starts them in dependency order and stops them together; `scripts/dev.mjs` is
the supervisor and `services/shared/devPlan.ts` holds the decisions it makes.
The most common live-path failure by far is not in this document: it is that the
token server is not running, which surfaces as `server-unreachable` and a Demo
label on the Tutor tab.

## The route

```
app  ──POST /session/start──►  token-server
                                 ├ resolves the user (Supabase JWT, or trusts the
                                 │   asserted id when neither key is configured)
                                 ├ refuses if the balance cannot cover a viable session
                                 └ signs a LiveKit join token whose metadata carries
                                     { lessonId, startRung, mode, snapshot, seedTopic,
                                       secondsRemaining }
app  ──joins the room──────►  LiveKit
                                 └ dispatches the job to the tutor-agent worker
agent  ─reads the metadata──►  builds LuvaniTutor or LuvaniConversation
       ◄──── audio ─────────►  Deepgram STT (multi, then fr) → selected brain → ElevenLabs TTS
       ◄──── data channel ──►  the wire protocol below
agent  ──POST /session/end──►  token-server debits the metered seconds
```

The agent is **authoritative**. The app renders what it is sent and sends what the
learner did; it never decides a rung, a grade or an end card.

On a learner exit, live scene/turn requests and queued speech are cancelled.
The saved recap and practice pack still finish in the background, by the founder's
2 October 2026 decision. Completion is shared by repeated finish calls, so room
teardown can await the same enrichment. A safety stop instead skips post-session
model work and saves no practice pack; its safety message finishes before disconnect.

## The four modes

Signed into the join token, chosen at `/session/start`:

| mode | agent | speech | how the learner answers |
|---|---|---|---|
| `lesson` | `LuvaniTutor` | full pipeline | speaking, or tapping an option |
| `lesson-text` | `LuvaniTutor` voiceless | none at all | typing, or tapping an option |
| `convo` | `LuvaniConversation` | full pipeline | speaking |
| `convo-text` | `LuvaniConversation` voiceless | none at all | typing |

The `-text` modes are not a degraded fallback, they are the product working as
intended for someone who cannot speak aloud right now. In `lesson-text` there is
no TTS, no STT and no model call at all: the published turn already carries the
tutor's line, the target and the support view, and a model has nothing to add to
a script.

**When nothing speaks, nothing hands the floor back.** Both voiceless paths start
the silence clock when the turn *renders* instead of when speech stops.

## C2 room presentation

The shared Home/Speak scene start uses one synchronous launch ticket while its
health check runs. Leaving and returning, changing the scene or account, and
unmounting invalidate that visit's result. A failed check retains the requested
speaking/typing mode for retry; a late result cannot open a room in a different
visit. HTTP health still proves only that the token API answered, not that a
worker joined or audio was heard.

If the tutor leaves while the learner's connection remains open, the shared
session owner closes the microphone and presents the existing dropped-session
failure; an empty room cannot recover through its composer. That decision is
deferred until LiveKit's current event stack settles so a reconnect's temporary
roster rebuild keeps its existing room. Transport cleanup retains an already
delivered authoritative recap and its saveable text, clears unfinished text,
and cannot release a newer room's audio. Explicit leave still discards the
in-memory recorder.

The recap's conversation sentence requires a positive whole measured learner
turn count. A room with zero turns, or an invalid count, says “You made time for
your French.” Positive counts keep the existing unaided/help wording, without
showing a score or count. This copy does not decide XP, streaks or settlement.

Guest live admission is distinct from authenticated admission. Production
`/onboarding/start` with `live: true` stays closed for the guest conversation;
only `scene: 'guest-cafe'` can open, behind `LUVANI_GUEST_SCENE=1` and its own
Redis budget (UI-011, runbook "Guest first scene"). When speaking is supported
but anonymous admission is disabled, `guest-live-unavailable` lets the existing
account flow preserve the plan and later reach the normal `FirstScene` entry.
An already authenticated unfinished setup uses its profile-completion owner.
Unsupported `convo` is checked first and returns `voice-unavailable` with actual
supported modes, without claiming an account can restore voice. The guest page
keeps truthful unavailable-speaking copy and retry; the existing authenticated
room recovery can offer its supported typed path. See
[onboarding handoff](ONBOARDING.md#account-handoff-when-guest-live-is-unavailable).

On the tutor worker, a production guest room runs only as the signed guest
scene (`scene: 'guest-cafe'`, mode `lesson` or `lesson-text`) and only with
`LUVANI_GUEST_SCENE=1`; the guest convo stays refused. A scene runs
`LuvaniTutor` with `scriptOnly`: no LLM client, no scoring, and a missed answer
gets the scripted rescue. Its voice proxy uses `guestSceneGate.ts` instead of
paid admission: Deepgram streaming and ElevenLabs only, at most 2 STT sockets
and 180 s of audio in total, at most 48 TTS calls, and only the signed voice,
the pinned model and the scene's allow-listed sentences (all in the warm
corpus). The room disconnects at its 180 s ceiling even if settlement fails.
See [the change contract](changes/guest-first-scene.md).

`live/C2LiveRoom.tsx` is the shared presentation used by first practice,
conversation and scripted lesson sessions. The existing session owners supply
every action and real state. A soft blue/lavender sphere sits above the thread;
tutor bubbles align left and learner bubbles right. Speaking and typing share
the same turns and transcript-visibility toggle. Hiding the thread keeps it
mounted, so history and scroll position survive. The toggle is session-local;
it introduces no transcript storage or transmission.

Typing places the composer at the bottom of the safe-area-aware room. Focusing
it or opening the keyboard hides Speaking/Typing and End session; closing the
keyboard, dismissing focus or sending restores them. Send and Enter use the
existing submission owner with a synchronous lock. In
`live/c2TranscriptPolicy.ts`, tapping the composer anchors the latest sent
learner message; before any learner message exists, it uses the latest tutor
message instead. Draft and partial recognition text do not count as sent turns.
Every relevant viewport/bubble layout retains that selected message fully above
the composer when it fits; an over-height bubble aligns its beginning for
reading. Only an actual composer focus starts a new reveal revision. Repeated
keyboard-show signals cannot reclaim the thread after the learner scrolls up;
a new deliberate focus can request the latest sent message again.

Incoming lines follow automatically while the reader is within 64 points of
the transcript end. A user scroll up cancels the focus anchor and automatic
follow; new lines expose “Latest message ↓” without pulling the reader down.
That action returns to the end and restores following. The same policy applies
in both reply modes and respects reduced motion.

Practice support starts collapsed and opens only through its explicit control.
New replies, updated hints and reply-mode changes never expand it automatically.
Keyboard editing temporarily hides the panel with the bottom controls while
retaining the learner's open/closed choice; dismissing the keyboard restores
that choice. Its accessible expanded state and the current room's support and
tools remain available through the same toggle.

The compact Speaking/Typing control changes presentation within the current
room and retains its history. A session started with a voiced `lesson` or
`convo` grant can pause and resume its existing microphone. A `lesson-text` or
`convo-text` grant has no speech pipeline: Speaking remains unavailable and
the room explains that it started in typing mode. Opening a mic cannot upgrade
that grant. Server admission, service recovery, safety-stop behavior, replay
eligibility, settlement and audio-focus rules remain unchanged.

**Listen only** is the voiced grant with the microphone kept closed, not a fifth
mode. The Tutor tab's Speak / Listen / Type choice and the Scenes screen's
"Listen only" lesson tile open a `convo` or `lesson` room with `listenOnly`:
`useLiveSession` skips the connect-time microphone publish (a lesson otherwise
connects hot), still calls `startAudio()`, and the screen opens the typing box.
Nothing new goes to the token server or the agent, so the tutor speaks as usual
and the learner answers by typing or tapping a choice. Speaking stays one tap
away; the in-room Type control already does the same thing mid-session
(`pauseMic`). The typed grants stay fully silent, as above.

C2's orb uses
measured room audio where available and the activity/reduced-motion-aware
decorative fallback otherwise; it adds no pronunciation claim.

## The wire

`packages/core/src/protocol/protocol.ts`. JSON over the LiveKit data channel,
topics `luvani.server` and `luvani.client`. `decodeServerMessage` never throws — a
malformed frame must not take down a live conversation.

**Agent → app**: `prompt` · `feedback` · `speaking` · `transcript` · `summary` ·
`convo` · `opening` · `recap` · `practice` · `drills` · `error` · `wrap-up` ·
`held-turn`

**App → agent**: `ready` · `help` · `skip` · `choice` · `hear` ·
`slower` · `english` · `say` · `typing` · `moment` · `mode` · `tap-to-send` ·
`send` · `leave`

A free conversation opens on `opening`: the tutor asks, out loud and in
English, what the learner wants to talk about — no menu, no chips. Whatever
they say or type becomes the scene (the agent treats a pre-scene `say` as the
topic).

The question is one of five authored lines and the suggestion after silence one
of three (`CONVO_LINES` in `services/tutor-agent/src/authoredSpeech.ts`, all in
the warm list). The index is `profile.stats.sessions`, so consecutive sessions
never hear the same opener; a count of zero falls back to a hash of the signed
session id (`openerIndexFor` in `convo.ts`). This holds for `memoryLocked`
sessions too, because a session count is not memory (VOICE-014). A paid
learner's remembered opener still wins when there is one.

Choosing `convo-text` never starts an AI suggestion timer on this screen. The
box stays blank until the learner supplies their own topic. Inside a scene,
ordinary turns likewise carry no suggested reply. One genuine rescue reveals
an English hint card, silently and without a model call; repeated help may
reveal a French line, and that rescue asks the brain for the tutor's step-in.
For an A0 or A1 learner at rung 1 or 2, the first such step-in on an exchange
also speaks one authored English line first, saying English is a fine way back
in (VOICE-013, `PEDAGOGY.md`). It is the turn's coach line and never the card's
French. After two silence rescues in a row with no reply (`RESCUE_PAUSE_AFTER`
in `convo.ts`), the tutor stops re-arming and waits; a typed or spoken reply or
a help tap starts the clock again, and a keystroke alone does not. So silence
alone never walks a scene through its beat cap to the recap. The recap's
`stats.learnerReplies` counts typed or spoken replies in the scene only, never a
topic picked on the choosing screen, a rescue or a help tap (F904). With zero
replies the recap still goes out, but the agent publishes no `practice`, runs no
curation or drills, and on the legacy path saves no conversation pack. On the
lifecycle path the checkpoint baseline is still written, because the checkpoint
RPC requires one once `learnerTurns` is above zero and a topic pick counts there. Every
pack carries `learnerReplies`; the token server never lists, opens by id or
hands back to a guest a pack with `learnerReplies: 0` (core
`isListedConversation`; absent means an older pack and is shown), and the
practice worker drills nothing for it. Account export still contains it.
The checkpoint's SQL key allow-list (`luvani_private.tutor_pack_v1`) accepts
`learnerReplies` as a whole number from 0 only from migration
`20261110120000`; without it every signed-in conversation ends at its first
checkpoint (F970). A new pack key needs the same migration.

Each turn context also lists the tutor's own questions so far this session,
the last six as said (`askedQuestions` in
`packages/brain/src/engine/askedQuestions.ts`), with an instruction not to ask
any of them again. When a reply repeats one anyway, the agent logs
`[luvani:conduct] repeated-question` with no learner or question text and makes
no second call (VOICE-014). A learner line that matches `sharesSadNews`
(a death, an illness, bad news) adds a SAD NEWS line to that turn's context, and
that turn can never end the session: `sceneDone` and all-beats-done wait for a
later turn, and the turn ceiling stretches by at most one (VOICE-015).

A scripted lesson speaks its expected paths from the script itself: the opening
line, every good or partial answer, every rescue and every skip go straight to
`session.say` through `scriptedSpeech.ts`, whose sentences are all in the TTS
warm list. Only a missed answer, which can be anything, goes to the pipeline LLM.
When `LUVANI_AUDIO_SCORING=1`, a spoken lesson answer is scored beside the
reply, never in front of it (VOICE-004): only an answer that matches the
reference line is sent, the paid route gets 16 kHz mono WAV converted in process
(`services/shared/liveScoringAudio.ts`), and a finishing lesson waits at most
`SCORE_SETTLE_MS` for scores in flight before writing the end card.
A mission (free conversation) is scored the same way, against the one line it
knows: the full line handed over on the second rescue. A spoken scene turn is
sent only while that line is shown and only when the raw transcript matches it
(exact, fillers or one slip), never a typed answer. The finishing conversation
settles scores with the same bound and the same skips (a safety stop, or under
five seconds left before the hard limit), and the recap carries `focusSound`
(one IPA symbol and the word it was heard in), which the app shows on the
recap's sound page. Each recogniser stream gets its own capture, because a
language switch restarts the recogniser's clock, every final segment of one
turn is kept, not just the last, and a final that arrives after its turn was
taken is dropped rather than carried into the next clip (F866). The line is read
from the published card, so a line no longer on screen is never the reference.
In production the score goes through the paid gate, so the bound lesson quote
must carry the reviewed scoring component (`services/shared/lessonScoringQuote.ts`)
and its binding must declare `kinds` including `scoring`; startup refuses the flag
otherwise (F863). Activation acceptance before the flag goes on for anyone: one
hosted lesson shows a Speechace 200 and a `scored` end card. Also confirm
Speechace's billing unit and rate: if it bills per second, recompute `microUsd`
as max(per-call × 48, per-second × 900) before the flag goes on. Follow the
activation order in `deployment/PAID_ADMISSION.md`.
A speech-dataset seam (`services/tutor-agent/src/speechClips.ts`) sits after a
scored reference line, and it does nothing unless `LUVANI_SPEECH_DATASET=1` and
the learner's consent bit are both on. Nothing sets that consent bit today, so no
audio is kept or sent; see [docs/changes/speech-dataset.md](changes/speech-dataset.md).
The app measures the learner's wait on the device: from the confirmed final
transcript to the worker's `speaking` frame, logged as
`[luvani:live] reply-latency` and kept in `LiveDiagnostics.replyLatencyMs`
(`apps/mobile/src/live/replyLatency.ts`).

A conversation started from a practice topic card skips the question. The join
token carries a `seedTopic`, the opening names the topic instead of asking for
one, and the scene is built from it straight away. Everything downstream is the
same code path, including the request-grounded recovery scene when the frame
call fails.

A `seedTopic` is `{ fr, en, brief? }`. `fr`/`en` are the short title the
learner read; they are the only part spoken or published. `brief` (at most 240
characters, tutor only) is what the scene is built from and what the pack's
learner goal records; a recovery scene keeps the title as its visible title. A
seed with a brief is a fresh topic and opens "{Title}. Let's talk about it." /
"{Titre}. On en parle."; a seed without one is a continuation and opens "...
Let's talk about it again." / "... On en reparle." The brief is safety-screened
with the title before anything is said.

### One spoken answer, not a lecture

On an ordinary free-conversation turn, the learner hears the French character
reply and, only for a genuine scene shift, one short English scene-setting line.
Routine correction cards remain visible and feed the recap, but are not read
aloud over every exchange. Once per voiced scene, an eligible inline finding
about the learner's actual confirmed words can be echoed briefly inside the
character's French reply. No recast is invented for a clean turn; deferred
findings, narration shifts and English-help turns keep their existing policy.
The correction and combined line must fit short speech budgets (120 characters
and twenty words on the low rungs; 240 and forty above them), or only the card
remains. The original character, display meaning and one speech handle remain.
The augmented line passes the existing output guard before display and speech,
and the actual guarded dialogue replaces the corresponding assistant history
entry for later turns and post-session work. The typed twin stays unchanged.
This does not broaden the output guard's categories or validate model-generated
French/voice fluency; native TTS still needs testing.
When the learner reaches for English, the one
short English-to-French hand-back takes that single support slot before the
French reply. This keeps the tutor responsive without making every answer sound
like narration, correction, and roleplay glued together.

The conversation-only memory brief now supplies the same last five repaired
saved notes to the frame and every turn, labelled as editable tutor memory
rather than an exact past utterance or an invented conversation/date source.
Paused memory supplies no brief. A session signed `memoryLocked: true` (free or lapsed
learner) also supplies no brief, skips the remembered opener and extraction, and
returns the received profile memory unchanged in the recap. Relevance and at most one natural sourced
recall are prompt guidance; a real model test is still required before claiming
reliable adherence. No extra model call or new decision threshold was added.

If the scenario-builder call times out, fails, or returns an invalid frame, the
agent opens a small request-grounded frame instead. The learner's words remain
the scene setting and ride every later turn; a provider failure must never turn
an arbitrary request into the café fixture.

After the recap, `practice` carries the session's curated leave-behind: at most
three topics, each with the few phrases worth keeping. The curator may add at
most two closely related, one-step-harder extension phrases so practice tests
transfer instead of replaying the transcript verbatim. Code caps extensions,
drops duplicates and matches every claimed session phrase back to the real
turn. Drills are authored from that same list across six supported formats, so
the topic cards and exercises describe one practice.

The selected brain is controlled by `TUTOR_LLM`. `openai` uses the Responses
API with strict schemas, Luna for live turns and scene design, Terra for
memory extraction and, since 2026-10-23, GPT-6 Luna for post-session drills
(`OPENAI_DRILLS_MODEL`; VOICE-008 in `DECISIONS.md`) and for curated phrases
(`OPENAI_CURATION_MODEL`; VOICE-012);
`anthropic` uses the Claude API; `groq` remains the free-tier plumbing option.
Every successful call contributes its tokens to the session's `[luvani:brain]`
log, and every call abandoned at its deadline is named there too. That per-call
line is a running trace, not the number to quote: the source of truth for what a
session cost is the single `[luvani:brain:summary]` line emitted once the analyst
calls have joined, which prices each activity from the model that actually
answered it. Input tokens are normalised per vendor before they are counted, so
uncached input, cache reads and cache writes are three disjoint buckets whoever
served the call, and reasoning tokens are reported inside output, never beside
it.

When the room disconnects the agent also prints one `[luvani:cost]` line for
cost per minute. It holds numbers only: the same 8-hex session prefix,
`ttsCharsBilled` (characters sent to the voice vendor), `ttsCharsCached`
(characters served from the authored disk cache), `ttsCharsReplayed`
(characters served from the session's replay memo), `ttsSpeed` (the session's
live voice speed, 1 for normal, printed whenever the session had a voice) and `sttSec` (seconds of
learner audio Deepgram reported receiving). A field the session could not
measure is left out, never printed as zero.

Each session's `CachedTTS` also keeps a small replay memo in memory. It holds
the audio of the last 8 non-authored lines it synthesized, up to 4 MB, and
evicts the least recently used line first. So when a learner taps "hear",
"english" or "slower" on a free-conversation line, they hear the same frames
again without a second vendor call. Only a line that finished cleanly is kept.
An interrupted, cancelled or failed line is never stored. The key is the disk
cache's own fingerprint, so another voice, model, setting or speed never
matches. Lines over 220 characters bypass it, as they bypass the disk. The
memo is never written anywhere and is cleared when the session ends. Authored
lines stay on disk and no longer expire, because their key already binds
voice, model, settings and text.

The live voice speed (VOICE-016) is chosen once at session start by
`tutorSpeedFor` and never changes mid-session; the "Simpler" pace changes
sentences only. The learner's signed `voiceSpeed` (`slower` or `normal`) wins.
Without it, scripted lessons and the guest scene run at `BEGINNER_SPEED`
(0.85), and a conversation does too until the profile's CEFR estimate reaches
A2. `VOICE_SETTINGS` itself carries no speed, so bundled clips, saved-phrase
Hear and the build scripts are untouched. With a speed, `buildTTS` sends
`{...VOICE_SETTINGS, speed}` to both models and the voice key gains
`speed=85`, so each speed is its own disk cache and replay memo; at normal
speed the key is byte-identical to before. Warm the slower copy with
`LUVANI_WARM_SPEED=slower` (or `both`; the default is `normal`, and any other
value refuses before anything is synthesized). Speed is excluded from the TTS
quote identity when it is a number from 0.7 to 1.2 (ElevenLabs bills
characters, not pace), so existing quotes keep matching; any other speed is
refused.

`LUVANI_CONVERSATION_TTS_MODEL` is an opt-in switch for the free-conversation
voice, and it is off by default. When it is unset, every line uses the pinned
`eleven_multilingual_v2` exactly as before. When it is set to
`eleven_flash_v2_5` (the only accepted value; anything else stops the worker at
startup), the live agent's `CachedTTS` gets a second ElevenLabs voice with the
same voice id, settings, output format and streaming latency, and only
non-authored lines go to it. Flash bills half per character ($0.04 against
$0.08 per 1,000). Scripted lines never move: every authored line, and the disk
cache, stay on `eleven_multilingual_v2`, and the warm-cache and voice-sample
scripts never build the Flash voice. The replay memo is keyed by the voice key
of the model that made the audio, so Flash audio never replays as the other
model. With the switch on, `[luvani:cost]` adds `ttsCharsBilledConversation`,
the part of `ttsCharsBilled` sent to Flash. Under the fish vendor the switch is
ignored with a startup warning. In production the TTS quote must include an
`eleven_flash_v2_5` component before the switch is turned on
(`deployment/PAID_ADMISSION.md`).

`spoke` and `silence` are **not** wire tags. They are engine inputs
(`core/session/session.ts`). Audio is the media track; silence is timed agent-side.

`choice` and `say` both arrive as answers and are graded exactly as a spoken turn
would be — with `phonemes: []`, so neither ever counts as an utterance that was
listened to. That distinction is load-bearing; see below.

## Audio, and what may be claimed about it

The product's second promise is pronunciation feedback that came from audio
measured against a known sentence. Getting that wrong quietly is the worst
failure available here, so the machinery is deliberately explicit:

- **`services/tutor-agent/src/utterance.ts`** sits in front of recognition via the
  `sttNode` hook, keeps a bounded (30 s) copy of the frames passing through, and
  cuts each utterance out on the recogniser's own word timings. Public API only:
  `session._subscribeAudioStream()` would also work and the underscore is not
  decorative, and reading `session.input.audio.stream` directly *steals* frames
  from the pipeline rather than copying them.
- The window is counted in **samples, not seconds**. 0.1 is not representable in
  binary, and after twenty frames the drift pulls a neighbouring frame into the cut.
- **`durationSec`** comes from the same place and is always used. It was hard-coded
  to `0`, which is why speaking share and longest turn read as nothing on every
  live session ever run.
- **Live scoring is built, and switched off.** Sending a live utterance to the
  scorer is behind `LUVANI_AUDIO_SCORING=1`, which stays unset until the
  activation checks above pass. Scoring runs beside the reply, never in front of
  it (VOICE-004, which closed F623): the brain answers without waiting, and a
  finishing lesson waits at most `SCORE_SETTLE_MS` for scores in flight. Missions
  are scored the same way on the handed-over full line (F866). With the
  flag off, a live end card reads `unavailable` and a recap shows no live sound. Drills and sound
  checks are scored today, by the token server's `/drill/score`, which does not
  read the flag. Their recordings are .m4a on a phone and WebM on the web, so
  each upload is labelled from its own first bytes rather than assumed to be WAV.
- **`services/shared/pronunciation.ts`** is the scoring seam. It picks the vendor
  by `LUVANI_SCORING_VENDOR`: TonePerfect by default whenever
  `TONEPERFECT_API_KEY` is set, Speechace when named or when its key is the only
  one. A vendor named without its key scores nothing, and the audio is never sent
  to the other one. Each utterance gets one deadline (5 s live, 10 s for a drill)
  shared by the single retry, and one random Idempotency-Key, so a retry cannot
  bill twice. A timeout, a refusal, an outage or an unassessable answer is no
  score, never a low one, and a session where no turn was scored is
  `unavailable`.
- **The alphabet is verified for 18 of the 36 sounds.** The one real TonePerfect
  response is committed as `services/tutor-agent/src/fixtures/toneperfect-fr.json`,
  and every symbol it returned is plain IPA that maps with no alias. The other 18
  have not been seen yet. The vendor marks the model experimental and its scale
  uncalibrated; the first success in a process logs the model id, and every
  success logs how long it took.
- **`services/shared/phoneMap.ts`** translates vendor symbols into the inventory's
  IPA and counts what it cannot place, so an alphabet change is one loud log line
  rather than a slow silence.
- **`SessionSummary.pronunciationStatus`** is `scored`, `clean` or `unavailable`.
  A session nobody listened to must never render the same card as a session that
  went well. `unavailable` says so in plain words.

## Audio levels in the room, and the microphone at the recap

Come alive (core loop 3.1 to 3.7, ledger F763 and F764) gives the conversation
orb the room's real audio. This is the plumbing; the orb's drawing reads it.

**Where the levels come from.** `useLiveSession` hands over the room's two audio
tracks as `audioTracks: { mic, tutor }`: the learner's microphone when it is
published (`RoomEvent.LocalTrackPublished`) and the tutor's voice when it is
subscribed (`TrackSubscribed`, before the web-only attach). Each is taken back
when it goes, by identity, so an abandoned room cannot clear the live one. That
state changes a handful of times a session and never per audio frame.
`live/RoomLevels` measures them, one file per platform:

| | Phone (`RoomLevels.native.tsx`) | Browser (`RoomLevels.tsx`) |
|---|---|---|
| Learner | `useTrackVolume(mic)`, an RMS every 40 ms | `createAudioAnalyser`, the RMS of `getFloatTimeDomainData` |
| Tutor | `useMultibandTrackVolume(tutor)`, 7 bands, 150 Hz to 4 kHz, every 40 ms | the same analyser, 7 log bands out of `getByteFrequencyData` |
| Pace | the native renderer's 40 ms | animation frames, at most one sample per 40 ms |

LiveKit's hooks set React state on every reading, so each lives in a leaf that
renders nothing; only the leaf re-renders. Every reading goes through
`live/levels.ts`, which is pure and tested, and the result is written into
shared values (`live/OrbAudio.tsx`, `OrbAudioContext`) the orb reads on the UI
thread. The web analyser is opened once its track exists, which is after the
learner's start tap, and a context the browser keeps suspended reads silence.

**The rules** (`live/levels.ts`):

- The learner's RMS becomes a level by `((rms - 0.01) / 0.20) ** 0.6`,
  clamped; room noise under 0.01 draws nothing. A recorder's dBFS uses
  `((db + 50) / 40) ** 0.8`.
- An envelope: it rises by 0.6 of the way per reading, and falls **by the
  clock**, the whole scale in 160 ms, so the same time falls the same distance
  however often it is looked at (F777). Falling towards zero, anything under
  0.01 is written as exactly zero, so a still ring is still.
- **The zero trap.** LiveKit's native volume hook only ever writes a reading
  that is not zero, so when the audio stops the last loud value stays put. A
  level with no new reading for 80 ms is silence (one reading may go missing
  without the ring moving). It is believed then but dated from the first
  reading that did not come, 40 ms after the last one that did, and falls from
  there, so a quiet level (a quarter of the scale or less) rests the moment
  the silence is believed. That is the ring; "Hearing you" keeps its own,
  longer wait (below). A reading with nothing in it (room noise under the floor, which the
  web analyser and a quiet phone keep sending) is no news either, so both
  platforms rest the same way. The meter runs its own timer while anything is
  above rest, because after the audio stops there may be no readings to drive
  it, and stops the timer at rest. A timer that fires late does not slow the
  fall, because the fall is counted from the clock.
- **Rest within 300 ms of silence** (acceptance check 7, F777). The ring's
  worst case is a full level: 40 ms to the first missed reading, 160 ms of
  release, and up to one more 40 ms tick before the meter looks again, so
  240 ms. "Hearing you" goes 260 ms after the learner's last voiced reading,
  300 ms if its timer runs one sample late. Before 7 October 2026 the release
  was 15 % a step after a 120 ms wait, which took over a second, and longer on
  a busy thread.
- The learner's level counts only on their turn: microphone open and the tutor
  not speaking. Otherwise it falls to rest; the tutor's voice coming back
  through the speaker is not the learner speaking.
- The tutor's seven bands are drawn against one running peak (decay 0.995 a
  step, floor 0.05), so the shape of the voice survives.
- **Fallback.** A track's level is `live` only once that track has produced a
  reading above zero. A processor that never starts, a browser whose audio
  context never runs, or a build without the native module leaves it false, and
  the orb keeps the loops it has always had. A new track has to prove itself
  again. Nothing is invented.

The constants as they stand (`live/levels.ts`):

| Constant | Value | What it does |
|---|---|---|
| `LEVEL_SAMPLE_MS` | 40 | The readings' pace, on both platforms |
| `STALE_AFTER_MS` | 80 | No reading this long is silence (two missed readings) |
| `ATTACK` | 0.6 | The share of the way a level rises per louder reading |
| `RELEASE_MS` | 160 | A full level falls to rest in this long, by the clock |
| `REST_WITHIN_MS` | 300 | The promise: at rest, and "Hearing you" gone, this soon after the last sound |
| `REST_BELOW` | 0.01 | Under this, on the way to silence, a level is exactly zero |
| `PEAK_DECAY`, `PEAK_FLOOR` | 0.995 a reading, 0.05 | The tutor's running peak |
| `HEARING_ABOVE` | 0.12 | The line for "Hearing you" |
| `HEARING_ON_AFTER_MS` | 250 | Above the line this long before the word shows |
| `HEARING_OFF_AFTER_MS` | 600 | Below the line with readings still coming (a murmur), this long before it goes |
| `HEARING_SILENCE_OFF_MS` | 260 | No voiced reading this long and it goes, whatever the level reads; a shorter pause keeps it |

The timing ones (`STALE_AFTER_MS`, `RELEASE_MS`, `REST_WITHIN_MS`,
`HEARING_SILENCE_OFF_MS`) were set on 7 October 2026 to keep acceptance check 7,
and are held there by the tests `a level rests within 300 ms of silence` and
`the hearing word holds through the pauses between words, through the real
meter`. None of them **has yet been tuned by eye on a device**; tuned values
replace them here. The target is under 2 ms of
JS work per 40 ms sample on an iPhone 12 class phone, measured with the Hermes
profiler; that has not been measured yet.

**Lifecycle.** The meters run only while the app is in front of the learner
(`AppState`) and the room is the focused screen (`ConvoScreen` passes
`useIsFocused()` in, so `RoomLevels` never reaches for the navigator itself);
unmounting a leaf deletes its native processor, and leaving the room stops the
meter and writes rest. `ConvoScreen` wraps both of its rooms, the choosing
moment and the scene, so the levels carry across from one to the other. Under Reduce Motion the orb's bars hold
still, so the tutor is not measured; the learner is, because the listening ring
keeps three opacity steps. A meter that throws (a missing native method, a
refused analyser) is caught by `LevelsGuard`, logs
`[luvani:live] levels-unavailable` once, and costs the orb its levels, never the
learner their conversation. Nothing is recorded, kept or sent: the levels are
numbers read on the device and dropped.

**What the orb draws from them** (F764). The levels stay on the UI thread; the
orb branches on a few facts instead, which `createRoomFacts` in `live/levels.ts`
takes from every frame the meter writes and hands to `OrbAudio` as `room`:
whether each level is measured, whether the learner is being heard (their level
above 0.12 for 250 ms; back 260 ms after their last voiced reading, so within
300 ms of silence (F777), or after 600 ms below the line while readings keep
coming, a murmur or a noisy room), and whether the room is awake (`RoomLevels`
is focused and the app is active). The silence is counted from the reading,
never from the ring: a quiet voice's ring rests in the pauses between words,
and a word that followed it would go and come back several times a sentence.
A pause shorter than 260 ms keeps the word; a longer one is the end of a
phrase, and the next is heard after its own 250 ms. They change a few times a conversation, so the orb
re-renders a few times a conversation. `tutor/orbLayers.ts` decides the layers
from them: the listening ring from the learner's level, the live bars and the
core pulse from the tutor's bands (today's loop rests while they draw), the
thinking arc while `thinking` is true, the "Hearing you" word under the orb (its
accessible name stays the state's own), and one ripple on the goal tick that
completes a scene. A level that is not measured draws nothing new, and every
layer rests while the room is asleep, the caller pauses the orb, or movement is
reduced. `LiveSessionScreen` wraps the lesson in `RoomLevels` too, with the
microphone only, so its Speak circle wears the same level ring; nothing in a
lesson draws the tutor's voice, so it is not measured there.

**Silent in the room** (F765, decision D8). The goal ticks, the orb's ripple
and the scene's card move, and none of them plays a sound or a haptic: the
room's files import neither. A spoken room also holds the audio focus from the
moment it takes the session, and the microphone holds it while it is open, so
the sound gate and the haptic switch would refuse anyway; a typed room takes no
audio session and is silent because nothing in it asks. The recap is where the
conversation is heard: it starts its moment once nothing holds the
audio focus (`recap/useRecapMoment.ts`, after the release below), or after two
seconds, when a beat that still meets a held room is simply silent.

**An honest long wait.** `live/thinking.ts` `thinkingLine`: once the tutor has
really been thinking for 6 seconds (from the final transcript, see `thinking`),
the scene header reads "Still thinking. This can take a few seconds." when the
connection line has nothing to say. It goes with the answer. No artificial
minimum, no progress, no "analysing".

**The microphone at the recap (F763).** A conversation's recap renders inside
the room it ended in, because the enriched profile and the drills arrive over it
afterwards. The microphone used to stay published until the learner tapped Done.
Now, the moment the `recap` frame arrives and before the recap is set:

1. `closeMicForRecap` tells the circle (`micOpen` false, diagnostics
   `micPublished` false) and calls `setMicrophoneEnabled(false)`. A stopped
   session closes it too.
2. Once the mute lands, the microphone track is unpublished and stopped
   (`unpublishTrack(track, true)`, F777). A mute alone sends nothing but leaves
   the device recording, so the iPhone's microphone indicator stayed on over
   the recap. A session that never published a microphone has nothing to stop.
3. When the capture has stopped, `micClosedAtRecap` is set. A close that
   fails is never reported closed, and neither is one confirmed after the
   learner left or another start took the session (the room and the start
   generation are checked again when it resolves).
4. An effect asks `live/recapAudio.ts`: the recap has arrived, the close is
   confirmed, the tutor is not speaking, and the session was not stopped for
   safety. Only then does `releaseLiveHold()` give back the room's hold on the
   audio focus (`sound/audioFocus.ts`), so sound effects and haptics are allowed
   again and the recap may play its moment. A stop keeps the hold: it gets no
   moment, and its message may still be playing.

What this does not do: LiveKit's audio session stays up until `leave()` runs
`releaseAudioSession`, as before (on a phone the release also marks the audio
mode unknown, so the next sound sets a full mode). A start that comes after
the recap without `leave()` finds LiveKit's session still up: on a phone
`ensureAudioSession` takes the hold again and makes the session active again
(the recap's sound may have let the OS deactivate it), and on the web it takes
the hold again, so a live room is never left unheld (F777). The quiet door
(`switchToText`) still only mutes: it stays in the same room, and the circle
reopens the same track. And the
celebration queue does not start over the recap: `RecapScreen` holds it while it
is mounted, as every end card does, so the takeovers play after the learner
leaves. Device check outstanding: expo-audio setting the sound-effect mode while
LiveKit's audio unit is still running on iOS. If that reroutes or ducks audio on
the founder's phone, recap sounds wait for `leave()` instead (core loop risk 2).

## When the learner's turn ends (VOICE-010)

The session is VAD-driven. Silero (plugin defaults) reports the end of speech
550 ms after the last voiced frame, and in VAD mode the endpointing `minDelay`
acts as `max(VAD silence, minDelay)`. SDK 1.9 also builds its own audio turn
detector when `turnDetection` is unset: the local `turn-detector-v1-mini`
through `@livekit/local-inference` (French threshold 0.285). When it scores a
pause below the threshold, the wait becomes `maxDelay`. When the worker has no
native binding or no job inference executor, it scores every pause 1.0 and the
floor alone decides. Railway's logs say which (`local-inference native binding`).

The floor follows the learner (`services/tutor-agent/src/thinkingTime.ts`):

| Situation | `minDelay` | `maxDelay` |
|---|---|---|
| Rungs 1-2 (A0-A1), or no signed rung | 1,200 ms | 3,500 ms |
| Rungs 3-4 | 400 ms | 2,500 ms |
| Each cut-off this session | +400 ms, capped at 2,000 ms | the rung's |
| "Give me a moment" held | 2,500 ms | 2,500 ms |

A cut-off is the learner starting to speak within 1,500 ms of a committed turn,
before the tutor began its reply. The session is built on the starting rung, and
`agent.ts` calls `session.updateOptions({ turnHandling: { endpointing } })` only
when the value changes. The tutors report rung changes, the hold and each
committed turn through the injected `thinkingTime` sink.

Measured on 23 October 2026 (`scripts/measurePauseEndpointing.mjs`,
`docs/live-latency-evidence/2026-10-23-pause-endpointing.md`). Six voices say one
French sentence, with a pause spliced in the middle, through the real Silero
VAD and the real local model. These are synthetic voices, not learners.

| Pause | Cut off today, model / no model | Cut off at 1,200 ms, model / no model |
|---|---|---|
| 0.5 s | 0 / 0 of 6 | 0 / 0 of 6 |
| 1.0 s | 2 / 6 of 6 | 0 / 0 of 6 |
| 1.5 s | 2 / 6 of 6 | 2 / 6 of 6 |
| 2.0 s | 2 / 6 of 6 | 2 / 6 of 6 |

A 2,000 ms floor (two cut-offs) protects 1.5 s pauses. Only a moment hold
protects 2.0 s pauses. The model's scores sat close to the threshold (0.15 to
0.39 mid-sentence, 0.29 to 0.60 at the real end), so the fallback column is the
one that has to hold.

What it costs, from the last voiced audio to the turn committing (p50, same
clips): today 466 ms. Rungs 1-2 now take 1,090 ms (+624 ms), 1,490 ms after one
cut-off (+1,024 ms) and 1,890 ms at the cap (+1,424 ms). A moment hold takes
2,390 ms. Rungs 3-4 are unchanged. When the audio model holds a turn, the wait is
`maxDelay`: 3,500 ms at rungs 1-2 since VOICE-022 (2026-11-07; at 2,500 every 2.5 s
mid-sentence pause was cut, at 3,500 one in six, at no p50 cost, the price being a
misread ending that waits 3.4 s; `docs/live-latency-evidence/2026-11-07-pause-endpointing.md`,
synthetic voices; a moment hold at rungs 1-2 keeps the same 3,500 since the 2026-11-08 council review), 2,500 ms at rungs 3-4. The 4 s stuck-silence rescue clock is armed at the VAD's end of speech, so a held beginner turn commits about a second before it; a test pins that margin. A lesson may run
preemptive generation once more per held pause; the framework caps that at three a turn.

The recogniser has been Flux since VOICE-023, and Flux declares its own end of turn. LiveKit
still decides when the turn commits; see "English answers and the recogniser (Flux,
VOICE-023)" for what Flux's end of turn does to the commit, which is mostly a wait at
rungs 3 and 4 for its final transcript.

`LUVANI_ADAPTIVE_INTERRUPTION=1` (opt-in, default off) asks the SDK for LiveKit's adaptive
interruption mode, which tells a real interruption from a backchannel ("mm", "oui") so the
tutor stops for the first and not the second. It applies to rungs 3-4 only, and only to a
session that starts there: SDK 1.9 reads the mode once when the session is built and
`updateOptions` cannot change it. Below rung 3 the modelled lines are uninterruptible anyway
and a beginner's "oui" is often the answer. Its data path is new: while the tutor speaks, the
learner's audio streams to LiveKit's inference servers (`LIVEKIT_INFERENCE_URL` when set, else
LiveKit Cloud's fixed inference endpoint, with `LIVEKIT_INFERENCE_API_KEY`/`SECRET` falling back
to the worker's `LIVEKIT_API_KEY`/`SECRET`), which "Who else sees it" in the privacy notice names.
A detector that cannot be built or fails is logged and the session falls back to VAD
interruption; it never ends the room. `minDuration` and `minWords` are unchanged. The trial's measure is false barge-ins in `[luvani:metrics]` after a
rung 3-4 scene.

## Speaking quietly (VOICE-011)

The live room has a "Quiet voice" switch in its room menu (`…`, UI-014), under
"Show every line", shown while the learner is speaking to the tutor. It is client-only: the agent, Deepgram,
Silero and the VOICE-010 floors are unchanged. Turning it on opens the
transcript, shows one note ("Speak softly, close to your phone. {Tutor} can hear
a soft voice, but not a whisper.") and lowers the mic meter floor from 0.01 to
0.005 RMS. The value is stored on the device (`@luvani/quiet-voice/v1`) and is
off by default.

Why soft and not whispered (`docs/live-latency-evidence/2026-10-23-quiet-speech.md`):

- Soft speech about 20 dB under normal (around -36 dBFS) is heard. Its median
  word accuracy is 1.00, with the worst clip at 0.75 clean and 0.67 over a
  -50 dBFS noise bed. Silero fires at its default 0.5.
- A whisper is not. The Deepgram plugin passes every frame through
  `AudioEnergyFilter` from `@livekit/agents` 1.9, which stops sending audio
  whose 100 ms RMS stays at or under 0.004 (about -48 dBFS) after one second of
  quiet. A whisper held at a normal distance falls under that and never reaches
  Deepgram. Over noise, Silero also misses most real whispers at every
  threshold tried (0.5, 0.35, 0.25).
- That filter is the floor for any quiet speech. The meter's quiet floor of
  0.005 sits just above it, so the orb moves only for a voice the tutor can
  still receive.

All clips are synthetic (ElevenLabs). Founder recordings in
`artifacts/quiet-speech-2026-10-23/real/` and a device check are still owed.

## Nearly time to finish (VOICE-018)

A session used to end on the cap with no warning: the tutor said "Your session
has reached its time limit" as the room closed. Now the worker gives a heads-up
about a minute before and closes warmly after one more exchange
(`services/tutor-agent/src/sessionEnd.ts`, `SessionEndClock`).

- **When.** At the cap minus `HEADS_UP_LEAD_MS` (60 s), read from the same clock
  as the cap: `lifecycle.maxSeconds - lifecycle.elapsedSeconds()` on the
  lifecycle path, `maximumSessionSec` from the session start otherwise. A
  session that starts with under 90 s left gets neither the heads-up nor the
  close, and a guest scene keeps its own ceiling (`armSceneHardStop`).
- **How.** At the first gap (agent listening, learner silent, both queues idle)
  the tutor's `wrapUp()` publishes the payload-free `wrap-up` frame and says
  "We're nearly out of time. Let's finish this one together." The app shows
  "Nearly time to finish. {Tutor} will wrap up after this." with no number:
  the room never shows minutes left (UI-008, kept on 2026-10-25). A typed
  session gets the frame and the note only.
- **The close.** Once the learner has taken one more turn (help and skip count)
  and the tutor's reply has been spoken, `closeForTime()` stops in-flight
  replies, says "That's all for today. Thank you, à bientôt !", settles and
  closes the room through the tutor-owned path. While it closes, rescue stays
  dark and ordinary new turns are dropped, but safety still screens every one.
- **The backstop.** At the cap minus `CLOSE_BY_MARGIN_MS` (15 s), if nothing has
  closed, the learner is silent and no turn is held, the close runs at once.
  The close line's playout wait is bounded at `CLOSE_LINE_PLAYOUT_MS` (6 s).
  On the legacy path the close stands the timer down and arms a silent stop at
  the cap, so nobody hears "time limit" after "à bientôt". If they are
  speaking, the existing hard stop (lifecycle `onStop` or the legacy timer) and
  its copy still end the session at the cap. Since F1107 (2026-11-19) the
  lifecycle stop at the cap keeps the legacy order: paid work stops, the
  time-limit line goes out, the session settles and sends its summary or
  recap, and then the room closes. The line is skipped when the warm close
  has already begun (F1320). Once that close has begun, pipeline
  errors are logged and not sent to the app (F1308). The room closes within 5 s
  (`CAP_CLOSE_MS`) even if settlement never answers, so the app shows the
  recap and not the drop screen. A lost lease still disconnects at once,
  with no line. A guest scene keeps its own stop, and the
  lifecycle stop can still beat it (F1321). The signed cap is never extended.
- **Cost.** Metering is unchanged; an early close bills fewer seconds. Both lines
  are in `AUTHORED_SPEECH_LINES`, so `warm-cache` covers them once it is run.
- **Kill switch.** `LUVANI_SESSION_HEADS_UP=0` on the tutor role.

## Tap to send (VOICE-019)

An optional mode for anyone the pause floors still cut off. With it on, the
microphone stays open and the learner's turn ends only when they tap Send, or
when the recording cap is reached. Off by default; the learner turns it on in
Settings (Practice) or with the "Tap to send" switch in the room, and the choice
is stored on the device (`@luvani/tap-to-send/v1`).

- **Wire.** The app sends `{ t: 'tap-to-send', on }` after `ready`, after a
  reconnect, after returning from Type to voice, and when the switch changes.
  Send is `{ t: 'send' }`. The worker answers with `held-turn` frames: `open`
  (the learner started speaking), `closing` (it sends itself in about ten
  seconds) and `sent`.
- **Mechanism** (`services/tutor-agent/src/tapToSend.ts`). `agent.ts` intercepts
  both frames before the tutor, because the worker owns turn detection. On:
  `session.updateOptions({ turnHandling: { turnDetection: 'manual' } })`, applied
  only after `session.start()` has resolved (`markLive()`). Switching earlier
  overwrites the session's detector before the activity is built, and the
  session runs without it for good. Send: `session.commitUserTurn()`, which
  waits up to 500 ms for the final transcript and folds in the interim one.
  Send with nothing held is ignored. A Send or cap that lands while the tutor
  speaks waits until it stops, because the SDK drops a commit over
  uninterruptible speech; `sent` goes out only when the commit is made. An
  empty commit (a cough) re-arms the rescue.
- **Restoring is `null`, not the saved detector.** In `@livekit/agents` 1.9 the
  session's `turnDetection` holds the default audio detector object, and the
  recogniser keeps that object whatever the mode. Passing it back sets the
  recogniser's mode to an object, which switches VAD end-of-speech off for good.
  So switch-off restores `null` (how the session was built), or a saved string
  such as `'vad'` as itself. `tapToSendSdk.test.ts` proves it on a real
  `AgentSession`.
- **The cap.** `TAP_SEND_CAP_MS` (60 s) from the first speech of a held turn,
  with `closing` at `TAP_SEND_WARN_MS` (50 s). The SDK's own `userTurnLimit`
  fires only on transcripts, so the cap is our own timer.
- **Rescue.** While a turn is held, `armRescue` returns early in both tutors,
  so a pause mid-recording is never treated as being stuck. Before the learner
  says anything, the ordinary stuck clock runs. The cap bounds the dark time to
  60 s plus `STUCK_SILENCE_MS`. "Give me a moment" keeps working.
- **Modes.** A `mode` frame to Type turns it off (any held turn is sent first)
  and refuses it until voice returns; a session that starts typed starts there.
  Guest scenes never get it. `LUVANI_TAP_TO_SEND=0` on the tutor role makes the
  worker ignore both frames.
- **What it costs.** Barge-in by voice is off while it is on (the SDK sets
  `isDefaultInterruptionByAudioActivityEnabled` false for `'manual'`): words
  said over the tutor wait and land in the held turn. A lesson's preemptive
  generation does not fire during a held turn (0 model calls across several
  final transcripts and a 3 s pause in the SDK test), so a held turn costs no
  model calls. Recognition runs as it does for any open microphone.

## Spoken numbers, and the voice research (VOICE-020)

What the tutor speaks says numbers, prices, times and dates in words, in the
line's own language, never as digits. The rule is in the persona and the lesson
prompt ("HOW YOU SPEAK"), the scene builder's opening lines and the coach's
spoken `better` form. It carries no worked example: in a replay, a sample price
in the rule was copied over the price the scene had already set. Display code is
unchanged. The CONTRACT asks `betterWritten` to carry the digits; nothing asks
`frWritten` to, so a transcript line may show the spoken words.

The research behind it is "Luvani natural tutor voice"
(https://claude.ai/artifact/CasHwe4Yc6GC39EQ4TDqXc, 2026-11-04). It ranks the
next steps: a smarter turn-end wait now that the turn model is confirmed live on
staging, a short spoken bridge for slow replies, and a French blind test before
any voice switch. The staging tutor runs with `LUVANI_REPLY_FIRST_FRAME_TIMING=1`,
so `[luvani:scene-first-frame]` reports end of speech to first TTS frame.

## Serialisation

Two events can arrive at once — the rescue timer at four seconds, and the learner
starting to talk at four seconds and a bit. `services/tutor-agent/src/queue.ts`
serialises every state change, and a rescue captures a generation counter when it
is armed: if anything else was queued while it waited, or the learner has the
floor, it drops itself. Clearing a timeout cannot unschedule a callback that has
already fired.

"Every state change" means every one, and the way in matters as much as the
timer: a typed answer and an aide-moi tap take the queue exactly as speech does.
Both used to call the engine directly on the conversation path, which left the
moment unmarked — so a rescue already in flight still read as current and applied
on top of them. One moment of being stuck, two rescues.

## When it fails

`apps/mobile/src/live/failure.ts` enumerates twenty-two distinct failures, each with
its own words and its own way out; eight carry `canType: true` and offer the typed
route instead. `LiveErrorView` keeps a **Support details** panel, closed by
default and drawn after every recovery action, reporting whether
the token server answered, how long the room took, whether the agent joined and
whether it ever spoke — which is how you tell an environment problem from a bug
without reading LiveKit's logs.

The ordinary spoken worker checks the required keys and probes its selected
vendors before registration. A missing or deterministically rejected speech key
still refuses startup; it never silently offers a partly usable spoken session.

For a speech-credential outage, explicitly set `LUVANI_TYPED_ONLY=1` in **both**
`services/tutor-agent/.env` and `services/token-server/.env`, then restart both
processes. The supervisor checks the pair, pins the reviewed flag rather than an
inherited shell override, and refuses reuse of a token server advertising different
capabilities. Directly started/deployed services must use the same paired setting; there is
no cross-process capability handshake. A mismatched spoken grant is rejected by
the agent before audio construction and reported with zero usage to release its
lease. This cannot undo a trial already claimed by the mismatched token service,
and failed cleanup still needs the existing lease expiry/reconciliation. Checking
both deployed environments and real recovery is a release requirement.
This is operator-selected recovery, not automatic outage detection.

In that mode the agent skips speech-key requirements and speech-vendor probes,
skips VAD loading, and constructs no STT or TTS client for either typed mode.
LiveKit input and output audio are disabled and `vad: null` prevents the SDK's
implicit VAD. Transport credentials and the selected brain are still required. Both Claude CLI
options also require Groq for the scripted SDK lesson and a `claude --version`
check on direct worker startup; `claude-cli-all` never promises keyless lessons.
`GET /health` advertises only `lesson-text` and `convo-text`. The token API refuses
spoken starts before trial, lease or grant with a closed `voice-unavailable` code
and those two capabilities. The app offers “Continue by typing” for that reply;
a generic unavailable service still points at offline practice. The worker also
rejects spoken job metadata independently. To restore speech, set both flags to
`0` and restart after fixing the speech keys. No real credentials were altered
or live/native recovery session verified during this implementation.

## One hiccup is not the end (VOICE-021)

A session used to end on the first failure of anything. Now each part gets one
second try before the learner hears "cannot carry on":

- **A brain turn** (`convo.ts` `performBrainTurn`). A turn that fails for a reason
  other than a parse error or a refusal, with nothing spoken early and the session
  still open, is sent once more on a shorter clock: 10 s for the API brain, 30 s for
  the Claude CLI brain (the first try has 15 s or 45 s). The worker logs
  `[luvani] convo brain turn retrying` with the error only. The failed call is still
  metered. A second failure takes the old exit (`failInfrastructure`, a terminal
  `llm_error`). A parse error or refusal still goes to the rescue, as before.
- **STT, the lesson's chat model and TTS** (`agent.ts`). Paid and scene sessions get
  `maxRetry: 1` on each (it was 0), so a dropped vendor connection is reopened once
  and the app sees a recoverable notice. An error still unrecoverable after that retry
  ends the room as before: the worker's own error handler (`serviceFailure.ts`) closes
  it, so `maxUnrecoverableErrors` stays 1. A Deepgram reconnect opens a second stream,
  so the paid lesson quote books two STT streams (`scripts/paidQuotes.mjs`). The
  conversation already booked two of each language.
- **Heartbeats** (`sessionLifecycle.ts`). Three tries at 5 s each, every try bounded
  by the lease time left. Since F1106 (2026-11-19), a failed try that is not the last
  waits 1 s before the next one, cut to the lease time left, so a token server that
  refuses at once no longer spends all three tries in the same millisecond. The same
  wait sits between the two tries of a claim and of a turn save; their attempt counts
  are unchanged. Once the lifecycle has stopped, retries do not wait: settlement
  tries go back to back, as before F1106 (F1319). A staging restart probe decides whether 1 s is enough.

None of this charges the learner twice: the learner is settled on session seconds,
and a retry spends vendor effects inside the existing quotes.

Every session logs exactly one exit line when the room closes or the job shuts down:

    [luvani:session-exit] class=<brain-turn|lease|stt|tts|cap|learner-left|done|safety|start>

The first cause marked wins (`sessionExit.ts`). `done` is a finished lesson or mission,
`safety` a stop on a safety decision, `start` a session that failed before it began. `cap` is the close for time, or the lifecycle stopping at its hard
deadline. `lease` is any other lifecycle stop. `stt`, `tts` and `brain-turn` come from
a pipeline error that ends the room, or the brain turn's exit. `learner-left` is the
learner disconnecting, and also what an unmarked session reads as. One known limit: a
paid quote refusal reaches the worker as an STT or TTS error and is logged as that,
not `cap`.

### English answers and the recogniser (Flux, VOICE-023)

Learners are invited to answer in English (VOICE-013), but until 2026-11-07 lessons, the
guest scene and the mission scene ran nova-3 `fr`, which turns English into French-shaped
nonsense (F964). `scripts/measureKeyterms.mjs --conditions fr,multi,multi-ep25,flux`
measures it on 12 café lesson lines, 8 scene replies and 8 English answers, said by a
synthetic English-accented voice (clips in `artifacts/multi-stt-2026-11-06/`, results in
`docs/live-latency-evidence/2026-11-06-multi-stt.{json,md}`). Mean word accuracy:

| recogniser | lesson lines | scene replies | English answers |
|---|---|---|---|
| nova-3 `fr` (before VOICE-023) | 0.958 | 1.000 | 0.169 |
| nova-3 `multi`, endpointing 100 | 0.917 | 0.861 | 0.929 |
| nova-3 `multi`, default endpointing | 0.958 | 0.840 | 0.929 |
| Flux `flux-general-multi`, hints fr, en | 0.958 | 1.000 | 0.950 |

The rerun on 2026-11-07 (`--conditions fr,flux --run`, results
`docs/live-latency-evidence/2026-11-07-flux-stt.{json,md}`) gave the same numbers: Flux
0.958, 1.000 and 0.950, nova-3 `fr` 0.958, 1.000 and 0.169. nova-3 `multi` loses French
in the scene in both runs ("Sur place, merci" heard as "Surplasmercy"), so it was not
shipped. Flux keeps French and hears English. The voice is synthetic, so none of this
says how real beginners sound.

**What runs now.** Flux `flux-general-multi` with language hints `fr` and `en` hears
every session kind: lessons, the guest scene, the mission scene and the conversation.
`services/tutor-agent/src/recognitionPlan.ts` returns Flux by default. The env knob
`LUVANI_STT_NOVA_KINDS` (a comma list of `lesson`, `scene`, `convo`) puts a kind back
on nova-3 as before; an unset or unknown value changes nothing. `agent.ts` builds
`deepgram.STTv2` with the lesson's fixed keyterm list (VOICE-017) for lessons and
scenes and none for the conversation. The conversation's phase language switch
(`setSttLanguage`, choosing=multi then scene=fr) is skipped on Flux, so the hints stay
French and English for the whole session, and `setSttPhrases` (per-turn keyterms) stays
off on Flux. Under the paid proxy the stream goes to `proxy.deepgramBaseURL + '/v2/listen'`.

**The proxy and the quotes.** `paidVoiceProxy.ts` accepts `/v2/listen` and forwards to
`wss://api.deepgram.com/v2/listen`. Allowed query keys: `model` (`flux-general-multi`
only), `encoding` linear16, `sample_rate` 16000, `mip_opt_out` true, `language_hint`
(`fr` or `en`, sorted into the identity as an array), `keyterm` (the same caps as
nova-3: 16 terms, 100 characters, 400 bytes, identity marker `keyterm: 'prompted'`,
values never hashed), `eot_threshold` 0.5 to 1.0, `eager_eot_threshold` 0.3 to 0.9,
`eot_timeout_ms` 500 to 60000, and `numerals` and `profanity_filter` true or false.
`tag`, `redact`, `language` and `channels` are refused. The keyterm-strip fallback on a
quote mismatch works on v2, and `keytermSttConfigurationSha256(query, '/v2/listen')`
gives the Flux keyterm identity. `scripts/paidQuotes.mjs` books a lesson as 2 Flux
streams with keyterms, at $0.0078 plus $0.0013 a minute (Deepgram pricing page, read
2026-11-07: Flux Multilingual $0.0078 a minute pay as you go, keyterm prompting
$0.0013 a minute). The conversation books 2 Flux streams at $0.0078 (one shape,
`stt-convo-flux`, no phase languages). A dry generate gives $2.47 for a lesson and
$3.18 for a conversation per 600 s session at worst case; the derived per-account daily
budget is $6.40 (was $6.80) and the global one $20 (was $21). The guest scene is
admitted by `guestSceneGate` (2 STT sockets) and is not quoted.

**What Flux's own end of turn does.** Flux declares its own end of turn, so the first
question was whether it would split a learner's slow sentence. `scripts/measureFluxEot.mjs`
(results `docs/live-latency-evidence/2026-11-07-flux-eot.{json,md}`) streams the six
French sentences of `artifacts/voice-comparison-2026-09-19`, each with a pause spliced
into the middle, through Flux at the default `eot_threshold` 0.7. These are synthetic
voices, not learners. A split means Flux declared EndOfTurn inside the pause:

| Pause | Flux split the sentence |
|---|---|
| 0.5 s | 0 of 6 |
| 1.0 s | 4 of 6 |
| 1.5 s | 5 of 6 |
| 2.0 s | 6 of 6 |

From the last voiced sample to Flux's EndOfTurn took p50 699 ms and p95 977 ms (for 0.5 s
pauses, p50 843 ms and p95 1,102 ms).

What this means for the room comes from reading SDK 1.9's `audio_recognition.js`, not from
a measurement in a room. LiveKit keeps the turn: `turnHandling.ts` is unchanged, so
Silero VAD, the local turn detector and the VOICE-010 floors still decide when a turn
commits. A Flux split only delivers the first half as an early final transcript. The SDK
appends the second half's final to the same user turn as long as the floor has not
committed it, and the VAD's start of speech cancels the pending commit, so the 2026-10-23
cut-off results still hold. The cost is latency at rungs 3 and 4 (floor 400 ms): the turn
can only commit once Flux's final has arrived, about 700 to 1,000 ms after the last word,
where nova-3's final arrived almost at once. Rungs 1 and 2 (floor 1,200 ms) are unchanged.

Still open, held in F695: measuring this in a room, and calibrating on real learners.
Not adopted: `turnDetection: 'stt'` (Flux owning the turn) and `eot_*` tuning. They are
the next experiment if the room latency at rungs 3 and 4 matters.

A live replay with what Flux transcribed (`scripts/measureLiveTurn.mjs`, cases
`cafe-flux-coffee` and `cafe-flux-outside`, results
`docs/live-latency-evidence/2026-11-07-live-turn-flux-english.json`): "A coffee, please."
was recast by the brain as « Un café, s'il vous plaît. », with the coach line "You're
ordering a coffee: « Un café, s'il vous plaît. »". 6 calls, spoken fields p50 2,306 ms.

## Scene reply dispatch timing

The worker's `[luvani:scene-latency]` summary measures the framework's detected
end of a confirmed spoken scene input to the guarded `say` dispatch. Each input
captures its own record before queueing. Typed input, choosing/opening speech,
bridges and recovery never become successful samples. A failed model reply is
counted as failed; a stopped pending reply or a switch to typing is cancelled.
Missing or non-monotonic marks are counted, not replaced with zero. The summary
uses nearest-rank p50 and p95 over the last 128 eligible dispatches and always
reports n and its failure/cancellation/missing counts. This is worker dispatch
latency, not recognition quality, TTS delivery or sound at the learner's phone.

The former untagged first-audio hook could attach an opening or an older cached
sentence to a newer record. Speaking-state transitions also included bridges
and recovery. They no longer contribute per-turn timings. Separate vendor
`[luvani:metrics]` lines still expose vendor first-byte and EOU metrics, without
being combined into scene latency. SDK 1.9's inspected public seam has no supported
first-frame callback carrying the returned speech handle ID. The summary therefore
states `first-audio=unmeasured phone-audible=unmeasured`. Actual correlated first
frames and phone audible p50/p95 require live/native proof.

### Session latency line (F1334)

When the room disconnects, a conversation also logs one
`[luvani:session-latency]` line over the same eligible spoken scene turns (last
128). Each turn keeps its own absolute stage times (`TurnStageTimes` in
`timing.ts`, read per turn through the record's `stages()`):

- **speech end**: the learner's last voiced audio. The worker sees the user state
  go `speaking` to `listening`, which SDK 1.9 emits from the VAD's end-of-speech
  event, after Silero's silence window (`minSilenceDuration`, 550 ms by default).
  The worker subtracts that window, which is how the SDK computes its own speech
  end; the remaining error is one VAD window plus inference, tens of ms. The
  existing `[luvani:scene-latency]` and `[luvani:scene-first-frame]` lines keep
  the uncorrected VAD event as their boundary. `eou_metrics`, which carries the
  SDK's exact time, is never emitted here, because the completed-turn hook always
  ends in `StopResponse`.
- **end of turn**: the completed-turn hook ran (the framework committed the turn);
- then `brainSent`, `brainParsed`, `sayCalled`, and **first audio**, the first
  TTS frame of this turn's own reply (only with `LUVANI_REPLY_FIRST_FRAME_TIMING=1`).

The line gives `turns`, `first-audio` and `no-first-audio`, then n, p50 and p95
(nearest rank) for `speech-to-audio`, `eot-to-audio`, `speech-to-eot` (the
turn-end wait), `eot-to-brain`, `brain`, `brain-to-say` and `say-to-audio`:

```
[luvani:session-latency] turns=12 first-audio=10 no-first-audio=2 speech-to-audio-n=10 speech-to-audio-p50=3020ms speech-to-audio-p95=4710ms eot-to-audio-n=10 eot-to-audio-p50=1680ms eot-to-audio-p95=3410ms speech-to-eot-n=12 speech-to-eot-p50=1290ms speech-to-eot-p95=1610ms ...
```

A turn with no first audio (a failed brain turn whose recovery line is not a
data point, a cancelled reply, a reply interrupted before its first frame) is
counted once in `no-first-audio` and left out of every span that ends at first
audio; it still counts for the stages it reached. A span with a missing,
non-finite or backwards endpoint, or longer than 15 minutes, is left out of that
span rather than printed as zero. With first-frame timing off the line ends in
`audio-timing=unmeasured`. Opening, rescue and bridge lines are not learner
turns and never enter it. A tap-to-send turn's `speech-to-eot` includes the wait
for the tap. Phone playout is still not in it.

### The correction gate (F1337, `LUVANI_CORRECTION_GATE`, off by default)

With `LUVANI_CORRECTION_GATE=1` the agent filters the brain's `coach` in code
(`correctionGate.ts`, synchronous, no call) before `integrateTurn` and
`applyTurnToProfile`, and `speakEarly` gates the provisional turn the same way.
So a withheld finding is never shown, spoken (no coach line, no in-character
recast), kept for the recap or written to the profile, and nothing tells the
learner it was withheld. A turn that blocked, or whose every finding was
withheld, writes no error pattern to the profile (F1357); `usedWell` still lands.

- **R1:** a finding survives only if its quote is in the words the brain was
  given, by `correctionSourceMatches` after folding case, curly apostrophes and
  the quote's edge punctuation (the English-mix recast, bench x01, survives).
- **R2:** a `blocking-error` is never shown or stored. The turn still grades as
  a miss (`taskAchieved` is passed as false), so the beat stays and the retry
  ladder carries on. The first on a beat is the ask-again: the model's own
  in-character reply, a normal tutor turn with its English. A second on the same
  beat goes to the existing rescue: after the reply, the agent applies the help a
  tap on Help gives (`applyRescue`), so the support card renders. It is a
  system rescue (F1358): the poor grade already dropped the rung and spent the
  attempt, so it drops no second rung, counts no rescue and spends no attempt.
  The beat asked again is held in memory on the tutor class, never in the state
  or the pack (F970).
- **R4:** a `textbook-phrasing` finding whose form is not on the authored
  spoken-form list (`onSpokenList`, `SPOKEN_FORMS` in brain's `grading.ts`) is
  withheld, not kept for the recap (F1354, founder 2026-11-30). It runs after R2
  and R1 and is not a block: no ask-again, no rescue.
- **Ask-again tone (F1359):** on a turn marked ask-again or rescue, a reply
  that asks for a repeat or remarks on the pace (`asksToRepeat`, the pattern the
  bench scores) is replaced by the authored carry-on line (`CONVO_LINES.carryOn`,
  the same swap `guardView` makes), and the agent logs
  `[luvani:conduct] ask-again-tone session=<first 8 of id>` with no learner or
  reply text. Reply-first streaming hands the reply over before the coach, so
  `speakEarly` never speaks a reply that fails the pattern; the full turn decides.
  When only the English fails after the French was spoken early, the screen
  shows the spoken French with no English, never the carry-on line's (F1360).
- **Prompt:** the flag is passed to every `buildSystemBlocks` call and to
  `prepareTurn` and `integrateTurn` (F1336's prompt and inline rule), so a
  session keeps one cached prefix. With the flag unset nothing changes.

### Eval capture (dev only, F1335)

`services/tutor-agent/src/evalCapture.ts` writes one JSON line per learner turn
in a conversation, so a founder test session can be replayed through the
accuracy bench. It is off unless `LUVANI_EVAL_CAPTURE_DIR` is set.

- **What a line holds:** `sessionId` (the signed session id, which also names
  the file `<dir>/<sessionId>.jsonl`), the learner turn number, `kind`
  (`conversation`), `sceneId` (the mission id, or null for a free scene), `cefr`
  and the rung the turn was answered at, `input` (`spoken` or `typed`), `heard`
  (the recogniser's words before repair), `transcript` (the words the brain was
  given), `sttConfidence` (one value per final segment, null where Deepgram gave
  none), `sttWords` (each final segment's words with their confidence, null
  where none came, F1349), the `findings` the gate kept (kind, quote, better,
  weight, and `shown`: `inline` or `recap`, as the engine decided), the turn
  `quality`, the turn's `stages` from the reply timing record above, and the
  correction gate's `withheld` findings (each with its rule, `R1`, `R2` or `R4`),
  `askAgain` and `rescue`. `recogniserSuspect` marks a forced advance right
  after a withheld or blocking turn (F1352): recorded as with-help, but maybe
  the recogniser's doing. Lines are `v: 2` since the gate replaced the empty
  `verdicts` list.
- **What it never holds:** audio, the account id, email or name. Scripted
  `LuvaniTutor` lessons are not captured.
- **What it can still identify:** `heard` and `transcript` are the learner's own
  words, which may name people, places or other personal details. The session
  id is pseudonymous but can be linked to an account through the session claim.
- **Stage times** are absolute `performance.now()` values. A record is written
  when the reply is dispatched, before its first audio, so `firstAudio` is
  absent unless the reply had already started from streamed fields. Typed turns
  have no stages.
- **Confidence carry-over:** segments the SDK dropped while the tutor spoke over
  the learner cannot be told apart, so they land in the next spoken turn's
  `sttConfidence`.
- **Files:** an unsigned local session (the all-zero id) gets a random suffix per
  conversation, so sessions never share a file. Leaving the room waits up to a
  second for the last lines to be written.
- **Refusals:** it captures nothing, and logs one `[luvani:eval-capture]
  refused` line, when `NODE_ENV` is `production`, when
  `LUVANI_LOCAL_DEVELOPMENT` is not `1` (the deployed entrypoint refuses to
  start with that flag), or when the dir (links followed, and case-insensitive on
  macOS) is inside this checkout or the main checkout it shares git with. The dir is created `0700`
  and each file `0600`.
- **Best effort:** writes are async, in order, and a failed write logs once and
  never touches the session.

Capture is local-only and for the founder only. On a local agent with
`LUVANI_LOCAL_DEVELOPMENT=1`, set it in `services/tutor-agent/.env` to a folder
outside every checkout, as an absolute path, for example
`LUVANI_EVAL_CAPTURE_DIR=/Users/you/luvani-eval/sessions`. A `~` is not
expanded, so it resolves inside the checkout and is refused. While it is set it
records every conversation session on that local agent, with no consent check
and no retention limit, so use it only for the founder's own test sessions.
Nothing deletes the files: once the bench run is done, delete the dir by hand
(`rm -rf /Users/you/luvani-eval/sessions`) and unset the variable. TestFlight
capture waits for consent UI and policy wording.

On OpenAI a live conversation turn streams (VOICE-003). `TurnSchema` writes
every field the spoken line depends on first (assessment, coaching, coach line,
narration, then `sceneReply`, whose `speaker` and `fr` stream before its
display-only `frWritten` and `en`). The moment the string value of
`sceneReply.fr` closes, `llm/spokenFields.ts` closes the partial JSON,
validates it against `EarlySpokenTurnSchema` (whose reply is `{speaker, fr}`)
and hands it to the worker. A `fr` key anywhere else, such as the narration's,
never triggers it. `speakEarly` in `convo.ts` folds the fields into a
provisional turn (reply `frWritten: null`, `en: ''`) and runs the same
integration, coach-line policy and recast the full turn gets, plus the output
guard on exactly what is spoken (the reply's French, the coach line and the
narration), then speaks. The reply's English and written form are guarded with
the full turn, on French and English together, before anything is displayed or
stored; if that guard rejects the English after the French was heard, the
heard French is shown with an empty translation. No partial field is ever spoken,
and any surface the guard would touch means no early speech: the full-turn path
then guards and replaces it as before. State, profile, the durable checkpoint
and the published view still wait for the whole turn, which shows the same
words; if it ever disagreed, the spoken words win the screen, with the full
turn's guarded English. If the turn fails after its reply was heard, the heard
reply is kept as the turn instead of a recovery line, shown with no
translation because its English never arrived. Speech therefore now starts before the checkpoint ACK, which is
a deliberate change of order: the ACK is the learning and billing proof, and a
failed checkpoint still ends the session as before. Typed rooms and the
Anthropic brain do not stream. In `[luvani:reply-stages]`, `brain` on a
streamed turn is the time to its spoken fields, and `viewToSay` is omitted when
speech started before the view.

`LUVANI_TURN_REPLY_FIRST=1` (opt-in, default off) moves `coach` after `sceneReply` in
the live turn's schema (`ReplyFirstTurnSchema`, with `ReplyFirstEarlySpokenTurnSchema`
as the early hand-over; `turnSchemasFor` picks the pair), so the reply's French streams
about 200 to 300 ms sooner. The cost: `coach` has not streamed when `sceneReply.fr`
closes, so `speakEarly` runs with no coach items and the in-character recast ("Ah, ...")
finds nothing to echo, and the early reply is spoken without it. The full turn still
carries the coach items to the screen as before (founder accepted this trade, 2026-11-07),
and a reply that was spoken early without a recast is not recast by the full turn, so the
screen shows the words heard without a disagreement. A reply-first turn that reached for
English waits for its coach: its French hand-back rides an inline coach item, so the
watcher hands over a second time when the top-level `coach` array closes (F983) and the
tutor speaks then, hand-back first. With the coach in hand the rung decides exactly as the
full turn would. Whichever hand-over speaks first wins; the second never says another
line, including on the retried attempt. Measured 2026-11-17 on a developer Mac
(`docs/live-latency-evidence/2026-11-17-voice-latency-local.md`): the coach closes about
1.8 to 3.0 s before the whole turn on English-reach cases. `scripts/measureLiveTurn.mjs` reads the
switch from the env file it is given. Both this switch and the service tier below are part
of the brain quote's configuration identity (`services/shared/paidExecution.ts`), so on
staging they go on only together with quotes generated with the same `STAGING_ENV` in
`scripts/paidQuotes.mjs`, or every live turn is refused as quote-mismatch.

`LUVANI_SPOKEN_BRIDGE=1` (opt-in, default off; `1` is the only on value, read once per worker) makes
the tutor say one short authored line, "Alors…" or "Hmm, voyons…" (`CONVO_LINES.thinking`, warmed
with the other authored speech), when a spoken learner turn has waited 1.5 s on the brain with no
speech dispatched for it, so the wait sounds like thinking. The two lines alternate, and a bridged
turn is always followed by at least one unbridged turn. It is never said on typed input, in a
voiceless room, or after the reply is queued (early or full), and it is dropped when the turn
fails, is cancelled or the session ends. It is speech only (no view, no history, not a turn),
uninterruptible, and the real reply queues behind it in the SDK's speech queue, so nothing waits
for it. It is said outside `replyAudio.dispatch`, so it never counts as the reply's first frame.

`LUVANI_TTS_STITCH=1` (opt-in, default off; `1` is the only on value) sends each free-conversation
sentence after the first of a reply to ElevenLabs with the tutor's previous sentence as
`previous_text`, so a reply keeps one prosody instead of a fresh start per sentence (research
rec 9). The previous sentence is the last non-authored line this session finished speaking
within 8 s; authored lines carry no context and end the run, because a cached WAV must be
context-free, and the ws transport never stitches. The request is the cache's own
(`elevenStitchedRequest` in `voice.ts`, the plugin's body plus the one field, at most 600
bytes of context); a refused stitched request falls back to the plain request before any audio.
`previous_text` is delivery input, excluded from the quote identity and never counted as billed
text (`describePaidHttp`, `checkEleven`), so the switch needs no quote renewal. Measured on
2026-11-07 (`docs/live-latency-evidence/2026-11-07-tts-first-audio.json`, 24 sentences each,
`eleven_multilingual_v2`, off the proxy on a developer machine): the per-sentence HTTP path's
first audio frame arrives at p50 329 ms (p95 380) once the connection is warm, the websocket
miss transport's at p50 437 ms (p95 554), and the socket also delivers a sentence whole, so the
`ws` knob buys nothing here and stays a dev-only setting; the paid proxy gets no websocket
route for it.

**The tutor's words with its voice (F988, VOICE-024).** When `speakEarly` speaks, it
publishes `{ t: 'tutor-line', textTurnId, narration, coach, reply }` in the same step as
the `say`: the narration as the view will show it, the coach line only when it is spoken
(an English reach or a way back), and the reply's speaker and French. The id is allocated
there and the turn's `convo` view reuses it, so the app adds the lines once and fills in the
English when the view lands. The view itself (English, support, goal ticks) still waits for
`await this.checkpoint()`. A refused checkpoint after an early line publishes no view: the
learner has heard and seen the French, and the room ends as before. Every view carries
`coachSpoken: true` when its coach line was spoken, so the app shows it as a tutor line
before the reply (the coach notice stays, founder 2026-11-17).

**Join-time warm-ups (F984).**
- *Voice connection:* after the paid proxy is built in a spoken session, `agent.ts` calls
  `proxy.preconnect()`. It sends one `HEAD https://api.elevenlabs.io/`, a constant URL with
  no headers and no body, `redirect: 'error'`, a 3 s timeout, under the proxy's signal, at
  most once per proxy and unawaited, through the same fetch the paid transport uses (no
  dispatcher of its own). It carries no key, so it is outside the paid gate and spends no
  effect. Measured from a developer Mac (2026-11-17): cold 330 ms p50, warm reuse about
  180 ms; connect plus TLS there is only about 36 ms, so the staging gap (1,312 ms opening
  first byte against 385 to 505 ms) is decided at the device session. Node's fetch drops an
  idle socket after about 4 s, so the warm connection helps only a first line said soon after
  join.
- *Brain cache:* `LUVANI_BRAIN_WARMUP=1` (opt-in, default off; founder yes 2026-11-17, Q2)
  makes `openScene()` fire one discarded turn call per session, after the opening is said,
  unawaited and outside the queue, under the session's live-work signal with the turn
  deadline, and not when closing for time. It is built by the same `turnRequest` helper as
  every real turn, with input `{ type: 'silence' }` and a no-op `onSpokenFields` exactly
  when real turns stream, so its paid identity is the session's own. It spends 1 of the 66
  turn effects (2 after a 429). Usage is metered as a `turn`; a failure is metered and
  logged as `[luvani:brain-warmup] failed` and nothing else: no recovery line, no view, no
  state, timing or bridge change. Measured 2026-11-17: the first call of a run had 0 of
  7,172 input tokens cached and its first token at 3.9 s, against a warmed p50 near 1.1 s
  with 6,300 to 7,000 cached.

**The learner's own words, live (F985 to F987), behind `LUVANI_LEARNER_CAPTIONS=1`**
(opt-in, default off; unset is today's behaviour exactly). `learnerCaptions.ts` sits in the
`sttNode` observer chain on both branches.
- *Captions:* each interim, preflight or final event publishes `{ t: 'transcript', final:
  false, text }` with the finals not yet taken plus the current interim, only when the text
  changed, at most four frames a second (a trailing frame carries the latest text) and 500
  bytes (the newest words kept). The segment buffer holds at most 32 finals and is emptied at
  every hook exit, which logs `[luvani:captions] frames=<n>` with no words. Every hook exit
  publishes the final line or clears the caption with an empty `final: false`. Typed and
  ended sessions publish none.
- *Join:* `joinHeard` rebuilds the committed text from the captured finals: at a split it
  drops a trailing `--`, `...` or `…` and lowercases the next segment's first letter unless
  the previous one ends in `.`, `!` or `?`; inside a segment a standalone `--` goes and the
  next initial is lowercased. Acronyms and the English "I" keep their capitals. It is used
  only when the plain space-join of the finals equals the SDK's text; otherwise the SDK's
  text keeps everything but the dashes. The same text reaches the screen, the repair step and
  the brain. A proper noun that starts a segment is lowercased (accepted).
- *Overheard:* SDK 1.9 drops a turn committed while an uninterruptible line plays ("skipping
  user input") after clearing its buffer. When the next committed text is exactly a trailing
  run of the captured finals, the finals before it were dropped. They pass `handleSafety`
  first, then are published as `{ t: 'overheard', text, turnId }` before the turn's own line.
  They are never sent to the brain nor counted in `learnerTurns` (founder 2026-11-17, Q4:
  shown, not answered), and `[luvani:overheard] n=<dropped finals>` is logged with no words.
  An app that predates the tag drops it. Words never followed by a committed turn stay a
  caption until the next exit clears it.

**Mission keyterms in conversations (F989)** are waiting on the quote cap: the conversation
quote already holds 15 components and `paid_quote_valid_v1` allows 16, so they come back as
their own change. Conversations still pass no keyterms.

`eleven_v4_turbo` first audio, measured 2026-11-08 by `scripts/ttsV4TurboCheck.mjs`
(evidence `docs/live-latency-evidence/2026-11-08-v4-turbo-first-audio.json`). Voice
`alexandre`, `pcm_22050`, the 12 French sentences of `measureTtsFirstAudio.mjs`, straight
at ElevenLabs off the paid proxy from a developer Mac. Timed from request to the first
audio byte (HTTP) or the first `audio` message (socket). Cold is the first sentence on a
fresh connection (14 samples). Warm is the later sentences (22).

| Model and transport | Cold p50 | Warm p50 | Warm p95 |
|---|---|---|---|
| `eleven_multilingual_v2`, HTTP stream | 384 ms | 328 | 363 |
| `eleven_flash_v2_5`, HTTP stream | 193 | 140 | 161 |
| `eleven_v4_turbo`, Text to Dialogue websocket | 184 | 93 | 238 |

v4 Turbo is served only by the Text to Dialogue websocket. Its cold figure includes the
socket open (open p50 82 ms). Its p95 is two slow sentences out of 22; the next slowest is
132. The socket streams a sentence in pieces (first to last chunk p50 442 ms against 39 for
v2 over HTTP), still far ahead of playback. The 2026-11-07 stack figure for v2 was 329.

Speed: the socket accepted `voice_settings: {speed: 0.85}`, and today's `VOICE_SETTINGS`
plus `speed: 0.85`, without error, and ignored speed both times (median per-sentence
duration ratio 1.000; v2 at 0.85 is about 17% slower). The API reference documents only
`stability` and `clone_strength` there. So the beginner pace (`BEGINNER_SPEED`) cannot be
set on v4 Turbo today. Its own pace is a little slower: median 3.52 s a sentence against
3.32 for v2 and 3.27 for Flash.

Billing (`/v1/usage/character-stats` by model): v2 0.40 credits a character (matches the
HTTP `character-cost` headers), Flash 0.20, v4 Turbo 0.20. The socket reports no
characters, and the account balance lags by more than 30 s, so the usage read is the only
per-model cost for v4 Turbo. All six tutor voices are verified for French on all three models. The
socket accepted `pcm_22050` and `enable_logging=false`.

An adapter would need (not built): its own TTS class over the dialogue socket (the LiveKit
ElevenLabs plugin 1.9 does not speak it), a websocket route and quote identity in the paid
proxy (it admits only the HTTP stream route today), `keep_alive` inside the 20 s idle
timeout, one voice per connection, and a plan's dialogue session pool (21 at once on
Starter).

Blind listen: `~/Developer/Luvani-Private/listening/tts-v4turbo-2026-11-08/index.html`, 12 pairs
of v2 against v4 Turbo at normal speed from the timed audio, A/B order balanced six and
six, not loudness-matched. Sealed key `docs/cogs-evidence/tts-v4turbo-2026-11-08/key.json`;
score with `--score <results.json> --key-dir docs/cogs-evidence/tts-v4turbo-2026-11-08`.
No model change follows from these numbers alone.

`OPENAI_LIVE_SERVICE_TIER` (opt-in, default off) sends OpenAI's `service_tier`
on the live turn and frame only, never on analyst work. Accepted values are
`priority`, `default`, `auto` and `flex`; anything else is ignored. Measured on
2026-10-22 on gpt-6-luna over 24 calls each, `priority` cut the time to the
spoken fields from p50 2035 / p95 2589 ms to p50 1249 / p95 1583 ms, and the
full turn from 3583 to 2111 ms p50. The API echoes `service_tier: "fast"` on
those responses. It is billed at OpenAI's higher priority rate, so the founder
decides whether to turn it on.

To measure the model side of this wait, run
`node --experimental-strip-types scripts/measureLiveTurn.mjs <env-file> <report.json> --reps 2`
from the repo root. It sends 12 synthetic café and hotel mission turns, built the
way the worker builds them, through the real client with `onSpokenFields`, and
reports p50/p95 for first token, coach closed, `sceneReply.fr` closed, spoken
fields and full turn, plus output tokens before `sceneReply` and the prompt cache
hit rate. Flags rewrite the request for A/B runs (`--model`, `--effort`,
`--verbosity`, `--service-tier`, `--instructions-patch`), and `--max-usd` caps
spend (a 24-call run costs under a cent on gpt-6-luna). The 2026-10-22 runs
behind VOICE-005 are in `docs/live-latency-evidence/`. It times the model only:
recogniser, TTS first audio and phone playout are not in it.

Set `LUVANI_REPLY_STAGE_TIMING=1` on the worker to investigate ordinary confirmed
typed and spoken scene inputs separately. The optional `[luvani:reply-stages]`
record reports queue, request preparation, model, integration, acknowledged
checkpoint and view dispatch durations. Spoken delivery also reports view-to-say
and input-to-say. Here “confirmed input” begins at the worker's accepted typed
message or completed speech hook, after recognition; it is not physical speech
end or a client send tap. “View dispatch” invokes the existing publication path,
not a phone receipt acknowledgement. The existing framework-EOU cohort is
unchanged, including its missing-boundary exclusions.

Each input owns its record before queueing. Typed and spoken summaries keep
separate last-128 windows and report missing, failed and cancelled work. The
active-record map is bounded to 128; overflow cannot become a fast sample.
Absent lifecycle ACKs, missing or non-monotonic marks and early exits never
produce successful duration samples. Opening, rescue, recovery and generated
topic setup do not enter this scene cohort. Logs contain fixed labels and
numeric durations, with no learner words or account identifiers. Both phone
receipt and phone-audible latency remain explicitly unmeasured by this recorder.

The shared OpenAI live-turn detail preference is documented in
[TUTOR_BRAIN.md](TUTOR_BRAIN.md). It applies to both input modes. Normal Typing
inside a spoken room still lets the tutor speak; the quiet door and `convo-text`
disable tutor audio. No endpointing, interruption, admission, voice selection
or checkpoint ordering changed for this optimization.
