# The pedagogy

The rules a beginner meets. The scripted lesson and free tutor share one ladder
for pace, promotion and rescue counts. They deliberately do **not** share one
support-disclosure rule: a script may teach by showing its target, while a free
conversation must let the learner author their own reply first.

## The four rungs

`packages/core/src/ladder/ladder.ts`. Lower means **more** support.

| rung | name | scripted lesson support |
|---|---|---|
| 1 | Echo | the whole French line, with its English meaning |
| 2 | Cued | two or three French options, the answer welcomed however it comes: said, typed or tapped |
| 3 | Prompted | an English hint. No French words |
| 4 | Free | nothing |

In a scripted lesson, whose line is on the card is **the learner's own next line** —
never the tutor's. Echo means repeat the line you are being handed, not the line
you just heard: a scene where the barista asks "vous désirez ?" and the card says
"vous désirez ?" has the learner playing the wrong role. A scripted lesson gets
this for free, because `LessonTurn` keeps `tutor` and `target` in separate fields.
Free conversation has one model call writing both, so `learnerSideSupport` in
`packages/brain/src/engine/conversation.ts` is what stands in for that split.

In free conversation every ordinary turn renders **no support at all**, whatever
the rung. The rung changes sentence length and pace only. `assistanceDepth` in
`packages/brain/src/engine/conversation.ts` owns the separate disclosure path:

| depth | when | free-tutor card |
|---|---|---|
| 0 | opening and every real learner attempt | nothing |
| 1 | first explicit help or genuine stuck interval | one English intent hint, no French |
| 2 | repeated help on the same exchange | the learner's possible French line |

Speaking or typing a real reply resets depth to zero immediately. This is a
code rule, not a suggestion to the model, so an easy learner level can never
turn the tutor into an answer prompt.

Movement: two consecutive good turns promote. A `poor` turn drops one. A
`partial` turn **holds** — dropping there punishes normal beginner performance. A
skip drops silently. A pause under four seconds does precisely nothing; the state
is returned unchanged.

## The rescue

Four seconds of silence (`STUCK_SILENCE_MS`) or an explicit "aide-moi" are the
same event: the rung drops, `rescues` increments, and `rescued` is set.
The correction gate's rescue after a second blocking-error (F1358) only sets
`rescued` and shows the support: the poor grade already dropped the rung, and
the learner did not ask.

In a scripted lesson, a rescue can still render the known target line, and the
tutor says that line for the learner to repeat straight from the script (see
`services/tutor-agent/src/scriptedSpeech.ts`), with no model call in between. In
free conversation, the first rescue renders only the English intent hint and is
quiet: nothing is spoken over a learner who may still be composing, and no model
call is made. A second rescue on the same exchange may reveal the French line,
and that one asks the tutor to step in. The tutor itself rephrases its own side
of the scene and never speaks the learner's answer over the card.

A reply that follows a rescue completes a scene objective only if no French was
given: after the English hint alone (all a typed scene's silence clock shows) the
reply is the learner's own and ticks the goal; once the full line was shown or the
tutor answered the rescue, it is a copy and does not (F928, `frenchGiven`).

**An English way back (VOICE-013).** The first time that second rescue happens on
an exchange, a beginner also hears, in English, that English is a fine way back
in. It fires only when all of these hold: the learner's CEFR estimate is A0 or
A1, the rung is 1 or 2, and they have not already reached for English on this
exchange. A third rescue does not say it again; a real reply opens a new exchange
with it available again. The line is authored, not generated, and rotates per
exchange within the session (`WAY_BACK_LINES` in
`packages/brain/src/engine/conversation.ts`, decided by `wayBackDue`):

- "You can say it in English. I'll give you the French."
- "English is fine too. Say it your way, and I'll help with the French."
- "Try it in English if you like. We'll find the French together."

It rides the turn's coach line, so a typed session reads what a voice session
hears, and it is spoken in the one English slot before the tutor's own simpler
French line. The card's French is never read back. If the learner then answers in
English, the ordinary English-to-French recast takes over. The ladder, the depth
table and the quiet first rescue are unchanged.

A rescue never advances past the thing the learner could not say. Scripted lessons
re-attempt the same turn; conversation refuses to complete the beat on the model's
`beatDone` after a rescue, exactly as it already refused after a reach for
English. Both are bounded by an attempt cap, so nothing can loop.

A mission goal ticks for the beat current before the turn when the brain's
`goalMet` is true (F949). The brain names in `scene.beat` the beat its reply moves
to, so in a mission a later named beat also finishes the current beat, but only
on a turn that meets the same earned-turn conditions as the tick (F971). Beats it
skipped over are finished but never ticked. A beat the attempt cap moved the
learner past without a tick is recorded on its task as `state: 'with-help'`
(`helpedBeatIds`, F1341), never as achieved. Nothing draws it yet.

Asking for help is never scored against the learner. Neither is hesitating, and
the tutor is instructed at every rung never to mention it.

**Time to think (VOICE-010).** A pause mid-sentence is not the end of a turn.
At rungs 1-2 the session waits 1,200 ms of silence before it decides the learner
has finished, against 400 ms at rungs 3-4. Each time a learner is cut off (they
carry on within 1,500 ms, before the tutor has answered) the wait grows by
400 ms, up to 2,000 ms. Details and measured costs are in `LIVE_VOICE.md`.

**Tap to send (VOICE-019).** A learner who wants all the time they need can turn
on Tap to send: the turn ends only when they tap Send, or after 60 s. While a
turn is held there is no rescue, because a pause mid-recording is thinking, not
being stuck. Before they say anything, the ordinary four seconds still apply.

**"Give me a moment"** is presence, not failure. It holds the rescue for
`MOMENT_GRACE_MS` (20 s), and while it is held the end of the turn waits 2,500 ms.
A stray sound does not spend the grace. Taps can push the rescue back by at most
`MOMENT_HOLD_CAP_MS` (60 s) per exchange, counted from the first tap. After that
a tap only restarts the ordinary four seconds, like a keystroke, so nobody is
stranded by a button. "Aide-moi" during a hold rescues at once, and the first
conversation rescue after a hold is still the quiet on-screen hint.

A sound that never becomes a turn (a cough, a word started and dropped) does not
switch the rescue off. The four seconds restart when the learner's sound ends.

## What counts as a right answer

`matchAcceptable` in `packages/core/src/lessons/types.ts`. Four routes, each
looser than the last, tried against the target, the turn's `accepts`, and its
acceptable options:

1. **exact** — after `normalise` (case, accents, apostrophes, punctuation).
2. **filler** — the same line with hesitation stripped (`euh`, `bah`, `alors`…),
   and only when the candidate does not itself contain that word. The polite
   set phrase "pas de problème" goes the same way (F1219, founder 2026-11-17).
3. **typo** — one Damerau-Levenshtein edit across the line, the same window the
   typed drills use (`packages/core/src/text/distance.ts` — one implementation,
   shared, because forgiving a typed answer and failing the identical spoken one
   is indefensible).
4. **content** — every meaning-bearing word present, small words loose, one edit
   per word, and no more than two extra words. The cap is what stops containment
   accepting anything with the right word in it somewhere. An added negation
   (`ne`, `pas`, `non`, `jamais`) that the candidate does not carry refuses this
   route, because it fits inside the allowance and says the opposite (F1068). A
   line that carries its own negation still passes as written, and on a line that
   already says no (`non`, `pas`, `jamais`, `rien`…) an added negation agrees with
   it: a restored `ne`, or "non merci, pas de croissant" (F1196).

Anything else that produced at least half the line's content words is `near`,
which grades `partial` — it holds the rung. A candidate the learner negated with
`ne`, `pas` or `jamais` never counts towards `near`; a stray `non` still can.
Below that is `poor`.

Behind `LUVANI_LEVEL_STRICTNESS` (off by default, read by the caller and passed to
`submitTurn` as `levelStrictness`), rungs 3 and 4 also require the small words
(`FUNCTION_WORDS`) exactly as the line has them, none missing and none added, and
every word in the line's order (F1342). This applies to the typo and content
routes, so "le voiture" for "la voiture" no longer passes on one edit. A slip
inside a content word still does. A line that fails only this requirement is
`near`, never `poor`: small words are what speech-to-text loses first, so a lost
article holds the rung instead of dropping it. Rungs 1 and 2 are unchanged.

A spoken transcript of nothing but hesitation (`Alors...`, `Euh.`) never reaches
the matcher unless the turn's own line is that word. `submitTurn` treats it as
silence, the same as an empty transcript: the rescue, with the line (F1068).

The pressure runs both ways and both directions are failures. Too strict and a
beginner who said the right thing with an "euh" in front is told "Not quite" and
dropped a rung. Too loose and the feedback stops being worth anything — which is
the criticism levelled at every competitor. The tests hold both ends: `euh un café
sil vous plait` must pass, and a different real French sentence must fail.

## Two independent axes

Words and pronunciation are graded separately (`grade` in `session.ts`). Wrong
words are `poor` no matter how beautifully said. Right words are `good` at any
accent a listener would have understood (`INTELLIGIBLE = 50`) — gating promotion
on accent would trap every learner with a strong English accent at Echo forever.

A null pronunciation score never invents a penalty.

In a live lesson the two axes are now also separate in time (VOICE-004). The
turn is graded and answered on its words alone, at once. Pronunciation is scored
in the background, only when the learner said the lesson's reference line, and
lands as evidence for the end card through `addPronunciation`, which never moves
the ladder. `grade`'s pronunciation rule still applies to callers that hand
`submitTurn` phonemes directly.

## One focus, one drill

`buildReport` in `packages/core/src/phonemes/scoring.ts` names **one** sound,
however many went badly, and always with a drill attached. Ranking is
wrongness × difficulty × confidence, with a 1.4× weight for phonemes that change
meaning, and a minimum of three samples before anything is flagged.

A phoneme with no drill is skipped and the next candidate is taken. Naming a
problem with no way to fix it is worse than silence — but so is falling silent
about a problem that *does* have a drill because a different one did not.

## Practice answer disclosure

The drill ramp is separate from the live support ladder. It now has five
stages across successful review sittings: options, tokens, typed retrieval,
spoken repetition, and own words. Reps 0 through 4 select those stages, so the
fifth sitting asks for meaning in the learner's own French. A missing format
falls back to the nearest easier one. Existing scheduling and the two-miss
limit stay in force; a miss earns no new rung. Own words checks the existing
semantic judgment, offers editable transcription or typing, and claims no
pronunciation or changed-situation transfer evidence.

A first incorrect drill answer shows the answer nearest to what the learner
gave and a one-line reason built from that same form and its English
("je vais prendre = I'll have"); an appropriate reply with several right
answers says it is one reply that works, and a French-to-English answer is
shown as English, never in guillemets. The exercise goes to the back of the
queue, so every other item comes before the retry; with fewer than two items
left the retry comes sooner, and it is still assisted. A right answer on the
retry counts as assisted (LEARN-003), never as right first time: it earns no
independent use, no XP for a clean answer or a typo, and no "Got right"
count. A second miss shows the answer again and sends the item to review
(LEARN-017, 2026-10-29). Two exceptions keep the retry honest: listen-type
hides the transcript on the first miss, so the retry still tests listening
(the learner can tap Hear it again when it comes back), and own words has no single
right string, so its retry shows nothing. Conversation matching and listen/read-and-choose use the same
two-miss limit with separate counts per item.
At the end of a drill sitting each phrase is marked settled (right on the
first ask, a typo included) or "Still settling". The learner may practise the
ones still settling straight away; that sitting is assisted and records
nothing, no grade, XP, first-try count or evidence, and offers no second retry
(LEARN-018). Tomorrow's review stays the real test.
A practice sitting pays XP the same way: only first-try answers, and a phrase
that had help earns no XP in that sitting, the same as an answer after a miss
(founder, 2026-11-24, F1152).
In Review, a card marked Again comes back in the same sitting; Got it or Easy
on it then counts as helped recall: no step up, no recall count and no XP, and
it returns tomorrow at the same stage (founder, 2026-11-24, F1153).
Changing items starts a fresh count. A correct answer completes immediately.
French choice exercises do not display English glosses that solve the question.
Translation prompts and pronunciation references remain visible where they are
the task's input, not its answer. Guided introductions and explicitly revealed
flashcards remain distinct from graded retrieval.

## What counts as learned

`packages/core/src/review/evidence.ts`. Every phrase carries one record, and it
holds three counts: retrievals, uses in conversation, and correct answers to
drills that changed the situation. The counts only ever go up.

Four states, and a phrase sits at the highest one it has evidence for. These are
not the support ladder above. That one is about how much help a turn gets, this
one is about what the learner has shown.

| state | what earns it |
|---|---|
| introduced | the phrase exists in the deck. Nothing has been shown yet |
| recalled | they produced it with the answer hidden, or reviewed it at all before this shipped |
| used | they used it correctly in a real conversation, at least once |
| transferred | they got it right when the situation changed |

Conversation outranks the flashcard on purpose. Nobody asked for the phrase; it
came out because the moment needed it. And knowing a line is not the same as
knowing when to use it, so the phrase that survives a changed situation sits
highest.

Recall means the answer was hidden first. A drill with the French among the
options is worth having and is not proof the learner could produce the phrase
unaided, so it does not earn this.

One deliberate exception, and it is worth naming rather than hiding. Any review
a card has ever had counts as recall, even one where the answer was showing.
Without that, everybody who had been reviewing before this shipped would open
their phrasebook and find it empty, and telling a learner they have shown
nothing is a worse untruth than counting a review that was easier than the ones
we ask for now. It reaches past the upgrade in two smaller ways too: a card's
first sitting is a scaffolded introduction, and a sound is always an
introduction, so neither is ever asked to produce anything. From here on the
count is the honest one, because a due card cannot be graded until an attempt
has been made.

`mastered` is no longer a state. It is a projection: three correct uses in
conversation, read off the same count, so a flag can never disagree with the
evidence that produced it.

### Help is not independence (LEARN-001, LEARN-003)

A use only counts when the learner said it without help on that exchange. If
the app had shown the hint or the full line, the brain records the use on
`timesAssisted` instead of `timesUsedWell`, so it moves neither `used` nor
mastery. The help stays visible; it just is not natural production.
In free conversation a reply after a hint or the full line earns no
unassisted credit on the ladder either (founder, 2026-11-18).

A form the coach quoted as wrong earlier in the session earns no credit for the
rest of it, neither `timesUsedWell` nor `timesAssisted`, and the end card leaves
it out of the wins by the same rule (LEARN-012). The better form the tutor
offered is not remembered, so adopting it later still counts.

A saved fix is said right only in a later conversation (F1650, founder
2026-12-17). The learner's own line, typed or spoken, holds the better line as
whole words, with no hint or line showing, and that turn's coaching does not
name it again. Code decides this, not the model's wording, so a fix does not
wait on the model listing the form as a phrase. Using the better line in the
same conversation that fixed it does not count: the line was just modelled.
The same mistake fixed again brings the fix back until a later conversation.
Only the fixes the recap shows are recorded. A one-word better line counts
whenever the learner says that word, since the rule is the whole line.

A drill answer that comes out right only after a miss is assisted too. The
phrase still grades `good`, but it comes back tomorrow at the same drill stage
(reps hold, ease unchanged) and earns no evidence. A changed-situation exercise
right only after a miss records no transfer. A first-try answer schedules
exactly as before.

### Suspected and recurring mistakes (LEARN-002)

One session's slip is a suspicion, not a weakness. An error pattern counts the
distinct sessions it was seen in, and it is `recurring` from the second one
(`RECURRING_SESSIONS`). The tutor's watch-for list takes recurring patterns
first and only fills the rest from suspected ones, so a learner with nothing
recurring sees the old top three by count.

A recurring pattern not seen in the last three completed conversations is
"getting better at" (`improvingPatterns`, LEARN-011). A legacy pattern whose
session count was repaired to one never qualifies. Stored examples are clamped
to 160 characters.

The Journey says both sides in words (LEARN-013). "Getting better at" names up
to two of those quiet patterns that have authored copy, and claims absence,
not mastery. "Needs another go" names up to three due phrases, not yet
transferred, that were missed in review or only said with help, oldest due
first. Lapses decide only whether a phrase is in, never its order or what is
shown.

Nothing here decays. What expires is the schedule, not the record, because a
thing that happened stays happened.

## Where the next session opens

`openingRung` in `ladder.ts`, one function for both engines. One rung below where
the learner finished. Once there is a `lastRung` it decides alone and the CEFR
band steps aside: what someone actually did last session is better evidence than
what they told an onboarding screen.

Which scene is suggested next is `nextScene` in `missions/spine.ts`: the
learner's goal orders the suggestion, never gates a scene and never changes the
level, which still comes only from earned scenes (`spineFrom`). Until the
learner has earned a scene it is the spine's opener whatever the goal, unless
they have a placement (below).
An onboarding placement (F917: "I can get by" is Basics, A1; "Feeling
confident" or "Skip ahead" is Everyday, A2) is passed as `startAt`: the
suggestion starts at the first unearned scene in that band or above, and goal
scenes below it are passed over; for a placed learner the goal leads from the
very first suggestion, which is the plan's `firstSceneFor`. A placement is a starting point, never
evidence: it earns no scene, moves no level and credits no ability, the
skipped scenes stay open to pick, and once everything at or above it is earned
they are suggested again. It follows the stated level when Settings changes it
and travels with that level in a merge.

The session brief offers up to three practice phrases, and code decides what
to ask of each (LEARN-005). A phrase only ever said with help comes first and is
marked unaided, so the tutor gives a natural chance to say it with no hint. A
phrase already used in conversation is marked new-situation, so the tutor changes
one detail and the learner needs it somewhere new. A phrase already used in a new
situation is left out. A continued conversation's own phrases rank ahead of other
due cards, and the scene frame aims at the same phrases first.

Success leads to a harder task (LEARN-006). After a session, up to two phrases the
learner used well (never one that was corrected) each get one transfer exercise:
the same phrase in a changed situation. A right first answer adds a transfer.

Journey's Your French counts only rise with evidence; the one way one goes down
is the learner deleting a phrase themselves.

## What the tutor remembers about the person

Memory notes carry their source (LEARN-007, LEARN-010). A note the learner wrote is
theirs and the tutor may use it as stated. A note picked up from a past conversation
is marked unconfirmed: before relying on it the tutor asks lightly ("C'est toujours
d'actualité, ton voyage à Lyon ?") and drops it for the session if the learner says no
or seems unsure. It never presents such a note as something they definitely said. The
learner's own typed goals reach the tutor in a separate block, as data for choosing
examples and topics (LEARN-009).

What comes into a scene is chosen for that scene. The five memory notes, the
mistakes to watch for and the phrases the scene aims at are picked by words
they share with what the learner asked for and with the scene built from it.
When nothing is shared, it falls back to the old choice: the most recent notes,
the most frequent mistakes, the weakest phrases. A habit the learner keeps
making is never pushed out by a one-off slip.

The tutor may also see one of the learner's own earlier attempts: the example
stored for the highest-ranked of the scene's mistakes whose example passes the
safety screens, as data after the memory notes. It
is told not to bring it up, not to quote it back and not to mention past
mistakes. It only helps the tutor see a repeat as a habit worth its one
coaching point. It is left out when memory is locked or paused, and when the
example fails the safety check or touches a sensitive topic.

## The invariants

A change that breaks one of these is a bug, however green the tests are.

- A learner who hesitates is **never** remarked on.
- A learner is **never** forced to speak aloud. Every spoken path has a quiet twin.
- A pronunciation score is **never** invented, implied or displayed unless it came
  from audio measured against a known reference. An unscored session says so.
- A learner is **never** stranded mid-scene. Every failure has a way forward.
- Free conversation always gives the learner the first attempt; its first rescue
  is a hint, and only repeated help reveals a possible line.
- A beginner (A0 or A1) stuck twice on one exchange hears that English is a way
  back in. The card's French is never read back.
- No score is ever shown mid-session. Numbers belong on the end card, where they
  can be given context.
