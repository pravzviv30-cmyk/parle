# Native iPhone handoff · Build 18

The founder requested the complete native preview alongside Expo in the existing repository. Base revision `ed779e5a`. Scope covers [the native app](../../apps/tempo-ios/README.md), the adjacent private relay, test registration and navigation to the project. The two clients keep separate entry points. Deployment and migrations are unchanged.

1. Native client. Keep tutor identifiers stable, put Marie and Alexandre first, preserve all six recordings and both device options. Validate preview, switch, typed replay and temporary onboarding.
2. Private relay. Test explicit permission, limits, stale replies, duplicate playback and withdrawal with injected providers. Register all four suites in the shared gate. Keep the credentials and the live test operator outside the repository.
3. Integration. Build the exported Xcode project, run the shared gate, check media and review the staged tree for sensitive material. Merge through the normal pull request checks.
4. Dependency audit. The base lockfile failed the high severity check. Update ws (including the tutor agent pin), js-yaml and node-forge. Keep both Expo signing paths pinned and isolated from the update client. Scope css-select 7 to react-native-svg 15.15.4 to bring in patched domutils. Overriding domutils alone broke the default selector adapter. Run the selector regression, check native SVG styling and export both Expo targets. Recheck the override when upgrading react-native-svg.

## Workspace migration

The voice speed tool writes into the private listening directory. Verify its default with the existing temporary-home dry run. Check the benchmark recording directory against the real checkout paths, including through Finder shortcuts. Keep historical paths in dated decisions as originally recorded.

## Checks

The local phone and simulator builds compiled. A temporary onboarding run preserved the stored profile by using isolated state. Simulator playback testing exercised selecting a tutor, hearing a sample, changing voice, sending a typed reply and replaying it from memory. The client does not certify pronunciation or sound quality from those checks.

Use the [test guide](../../apps/tempo-ios/Luvani%20iPhone/README.md) for device checks. The hosted release path and independent account consent validation remain outside this preview. See the pull request for the tested revision and integration results.
