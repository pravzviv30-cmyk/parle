# Luvani for iPhone · Tempo Build 18

Open [Luvani.xcodeproj](Luvani%20iPhone/Luvani.xcodeproj) in Xcode and select the **Luvani** scheme. Choose a simulator for local testing. For a phone, select your own signing team in Xcode. The build targets iOS 17 and later. Building the newer on-device dictation path requires a current SDK.

- [Native source and test guide](Luvani%20iPhone/README.md)
- [Speak and Ask Écho relay](AskEcho/README.md)
- [Expo app](../mobile/) and [production voice worker](../../services/tutor-agent/) remain separate.

From this directory, these checks require no live accounts. Use Node 24 and Xcode with the Rive iOS package available.

```sh
node --test AskEcho/*.test.mjs
xcodebuild -project "Luvani iPhone/Luvani.xcodeproj" -scheme Luvani -configuration Debug -destination 'generic/platform=iOS Simulator' build
```

The app runs locally by default. On a paired development build, online use requires explicit AI consent and a current private connection. Audio from a recorded tutor requires a separate session choice. No endpoint, credential or signing identity is bundled. This study does not provision a public service, create a production account or change hosted learner records.
