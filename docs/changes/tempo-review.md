# Tempo Build 18 review

Local integration on codex/tempo-review from 5724e2d7, 31 December 2026.
The coordinator owns integration and verification under the [native handoff](tempo-ios-build-18.md).

## Scope and checks

| Owner | Scope | Evidence sought |
|---|---|---|
| Storage | Idle Mac build caches | Measure disk recovery and confirm working trees |
| Placement | TempoPlacement, TempoCourse, TempoPlanViews | Compare new and returning plans across all levels and an all-unsure retake |
| Design | Welcome, tutor, Journey, practice, style and profile | Inspect type, task order, empty history and returning labels |
| Connection | AskEcho relay and tests | Explicit server-side limit and offline tests, distinguish Railway readiness from live model acceptance |
| Play | TempoPlay after design | Score and replay six rounds, retain drafts and test offline rehearsal |
| Motion | TempoMotion and shared drawings after design | Vary blinks, pause hidden motion, settle during reduced motion |
| Integration | Shared style, Welcome, Speak and Play presentation | Verify layout, quiet states, offline typing and recovery in the running app |

Use temporary profiles. Preserve the loading state during dictation setup, the
draft on connection error and the voice-only rehearsal exit. Check normal and
compact layouts, light and dark, and the next action after feedback. Hosted
provider acceptance requires a ready service and an authorised test session.

## Execution log

The storage review cleared stale local compiler files. Offline Swift harnesses
exercised the placement engine and all six games. The all-unsure retake lost
the previous plan on baseline and retained it with the candidate. The Play
harness passed 6,808 assertions and tested the handoff for 14 daily packs.
The motion harness sampled the three roles across 19 moods. The relay passed
79 offline tests with the explicit cap. Railway returned 503 on readiness.
The five source candidates were applied locally after review. npm ci passed.
The integrated Swift placement harness preserved all three previous checks and
the current drill position on an all-unsure retake. A retake with three actual
misses still produced a basics plan. The initial diagnostic sets vocabulary
and conversation. Listening uses its own practice history. Play rehearsal uses
the basic goal and leaves the learning ledger alone.

## Integrated verification

- The local gate passed 8,504 workspace tests, 533 shared checks and nine
  database checks replaying all 49 migrations each. The install found zero
  audit issues. The offline relay now requires an explicit ECHO_LIMIT of 1–600.
- The simulator build used the Luvani scheme, two jobs, pinned Rive and an
  isolated bundle identifier. Xcode emitted signed-framework stripping and
  unused App Intents metadata warnings. The SE at maximum accessibility size
  initially clipped Speak recovery. After moving it into the scrolling area,
  the French prompt and tools fit. With the microphone denied at standard
  size, typing was primary and Settings was secondary.
- The SE and 17 Pro fixture sweeps covered onboarding, the proposed plan,
  tutor choice, speaking, practice, Play and Journey. The first cold capture
  preceded the Welcome labels. A settled capture showed the title and both
  controls. Four sampled mascot frames differed in normal mode and matched
  in Quiet. History-off Journey showed the settings action.
- On 31 December, Railway API logs recorded three Upstash refusals at
  500,000 of 500,000 requests including the readiness probe window. See
  [backend operations](../BACKEND_RELEASE_RUNBOOK.md). The API and tutor
  list an OpenAI credential. A ready staging service and an authorised
  session are still required to verify a live response. Build 18 uses its
  [private relay](../../apps/tempo-ios/AskEcho/README.md) for online turns.
- Device audio, VoiceOver focus, interactive keyboard and interrupted sessions
  still need hands-on checks. Graphify was unavailable in this checkout.
  Hold publication for founder confirmation.

## Placement follow-up · 31 December 2026

Local work from `339ce7a8` in Luvani-Main. Keep the existing scoring, scene selection, profile format and navigation. The views use local state and add no loading or network dependency. Skipping still opens the basics, an all-unsure retake keeps the plan, and history-off listening makes no promise of adjustment. Audio failure keeps the existing text fallback.

| Owner | Files and dependency | Acceptance and status |
|---|---|---|
| Design | TempoPlanViews, existing AdaptivePlan | Done. Show the suggested reply, task and reset consequences before acceptance. Distinguish the three skills in Your plan. |
| Play | Read-only review after Design | Done. Flagged the one-time override and repeated history-off introduction. |
| Coordinator | TempoPlacement, TempoPlanViews, TempoPractice, native README and Tests/PlacementChecks after review | Integrated. Expose the pending override, use completed listening days for the introduction and label written practice on Today. |

The [native checks](../../apps/tempo-ios/Luvani%20iPhone/README.md#placement-and-practice) passed 300 seeded placement and plan round trips. The Debug simulator build succeeded with a skipped App Intents metadata warning. A launch during a rebuild failed. Reinstalling the completed build resolved it. On an isolated iPhone SE (3rd generation), the all-unsure retake kept Full sentence, and the accepted retake changed it to Short reply. The preview and conversation both showed “Ask for a ticket”. Inspected light and dark fixtures, accessibility labels, maximum text, and history-off listening. Adjusted the compact Today mascot to keep the plan label above the tab bar.

An isolated synthetic profile with no relay grant restored the advanced café task on launch. A retake previewed “Order a coffee” and the app restored that task after termination and relaunch. The saved phrase and scene stayed intact. Skipping placement opened the existing permission screen.

`npm ci`, `npm run gate` and `git diff --check` passed on the initial integration. After adding the native checks, the documentation link check failed because the new test file was untracked. Staging that path restored all 12 repository structure checks. Graphify unavailable. Manual VoiceOver speech and a live one-time pace override remain unverified. No publication authorised.

Final `npm run gate` passed with 8,504 workspace tests, 536 shared proofs and all migration checks.
