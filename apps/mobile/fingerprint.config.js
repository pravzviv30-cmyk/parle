// Updates leave the daily tutor clips out (app.json, assetPatternsToBeBundled), so a
// downloaded update plays them from the binary. Fingerprinting the clips and the manifest
// that requires them makes any change to either a new runtime version, so it reaches only
// a binary that embeds it. See docs/REMOTE_UPDATES.md and DEPLOY-006.
/** @type {import('@expo/fingerprint').Config} */
module.exports = {
  extraSources: [
    { type: 'dir', filePath: 'assets/daily-tutors', reasons: ['daily tutor clips left out of updates'] },
    { type: 'file', filePath: 'src/daily/tutorAudioManifest.ts', reasons: ['daily tutor clips left out of updates'] },
  ],
};
