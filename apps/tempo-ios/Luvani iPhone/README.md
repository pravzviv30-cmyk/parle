# Native Tempo

## Voice selection

New profiles start with Marie. Alexandre is second, followed by Émilie, Guillaume, Sarah and Anatole. The two original device options remain available. [TutorRoster](TutorVoices.swift) keeps the display order separate from the stored tutor index. Choosing a sample leaves the selection unchanged. Switching tutors turns off online speech for the new voice.

Start with **Build my plan**, choose a goal, complete or skip the level check, review permissions and listen to the tutor samples. On a paired build, turn on **Online voice** under the selected recorded tutor. The opening lesson question is a shared recording. Dictation stays on the phone. Review the text before sending. After a typed message, tap **Replay** to hear the reply. Voice replies can autoplay. Stop and replay share one short-lived audio buffer.

## Placement and practice

The written check suggests a starting level for phrases and a conversation reply goal. The result previews the task for the selected situation. Changing the reply goal in **Your plan** leaves the written level alone. Listening starts with short replies and adjusts separately when practice history is on.

An all-unsure retake keeps the current plan. Accepting a scored retake replaces the reply goal, any one-time pace choice and practice adjustments, including listening. Saved phrases and Journey stay. Today labels the written level separately from the next speaking task.

From the repository root, run the [placement checks](../Tests/PlacementChecks.swift) without a simulator.

```sh
mkdir -p output/placement-review
swiftc 'apps/tempo-ios/Luvani iPhone/TempoPlacement.swift' apps/tempo-ios/Tests/PlacementChecks.swift -o output/placement-review/checks
output/placement-review/checks
```

## Safe testing

- Launch with `-replay-onboarding` for a temporary learner. Return to the saved profile from Welcome or Settings, or relaunch the app normally. Do not reset the saved profile to test onboarding.
- On a simulator, launch with `-scene tutor` for the settings picker or `-scene guide` for onboarding. Add `-darkMode` for dark fixtures. These routes use sample data and cannot access the private relay.
- Launch with `-scene planHome`. Open **Your plan**, choose **Full sentence**, then retake the check. Three unsure answers should preserve the goal. One wrong answer followed by two unsure answers should preview **Short reply** and show the reset warning before acceptance. Compare the task with the next conversation. Use `-scene drill` for first listening and `-scene historyOff` → Today → Listen for the fixed-level explanation.
- Verify both system prompts on a fresh simulator. Test refusal, typing, Settings recovery, speech model availability and interruptions on a phone. A missing voice or expired pairing must leave a usable text path.
- The [relay contract](../AskEcho/README.md) describes separate permissions, caps and withdrawal. Never put a key or private pairing value in this project, an Xcode scheme or a committed file.

## Source map

| Files | Purpose |
| --- | --- |
| PreviewApp, TempoModel, TempoStyle, TempoMotion | Navigation, local profile, accessibility, drawing and motion |
| TempoPlacement, TempoPlanViews, TempoCourse | Adaptive placement, supported practice and plan |
| TempoWelcome, TempoProfile | Onboarding, tutor choices, voice options and consent |
| TempoPractice, TempoPlay, TempoJourney | Daily learning, games and evidence history |
| TempoSpeak, VoicePractice, VoiceFrench, TutorVoices, TutorDialogue, TutorPresentation | Conversation, on-device recognition, replay and feedback |
| EchoCamera, EchoImaging, EchoState, EchoChat, EchoCoach, EchoPractice | Photo capture, review, local conversation and optional relay |
| EchoFrench, EchoLibrary, EchoIntelligence, EchoOnDevice | Local vocabulary and language support |

The bundled animations use Rive iOS 6.32.1. Run `node Motion/build.mjs` from this folder to regenerate the three artboards. The sample image is for the simulator only. Local profiles are device-specific. The development relay keeps no long-term transcript.
