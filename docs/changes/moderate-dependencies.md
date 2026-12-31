# Moderate dependency findings

Owner is the dependency maintenance branch, based on 8ba44d2b. Scope covers the
root manifests, Expo CLI compatibility during installation, the container copy list
and the existing [CI contract](../../services/token-server/src/ciContract.test.ts).
App behaviour, authentication, audit policy and direct SDK versions stay unchanged.

## Verification and maintenance

1. Reproduce on the original lock. npm reported 26 moderate entries, including
   dependents of six affected packages. The new offline version check failed there.
2. Update fast-copy and semver on both installed major lines, terser and ua-parser-js
   within their existing ranges. Glob 13/14 and the Expo fingerprint minimatch 10
   range need overrides. Remove those overrides once their consumers accept fixed
   versions and a clean install passes the same checks.
3. Exercise the installed Expo helper. With glob 15 the original single-result
   lookup threw on the removed globStream API. The version-specific
   [installer](../../scripts/patchExpoCliGlob.mjs) wraps the lazy iterator as a
   Node stream. Remove it when the CLI no longer calls globStream. The fixture
   checks zero, one and multiple results. Backend-only installs skip the adapter.
4. Clean install, full and production audits, CI contract and release checks,
   server-only native module loads, isolated tutor registration, Expo exports
   for iOS, Android and web, and the native simulator build passed locally.
   Re-run the [full gate](../TESTING.md) and check the PR before merging.
   No paid provider or production session is needed for these checks.
