/**
 * What an over-the-air update carries (F1373).
 *
 * EAS Update takes at most 1,000 assets per platform in one update. The 2,400 daily tutor
 * clips alone pass that, so every preview publish from main failed at upload. Updates
 * now leave the clips out (`expo.updates.assetPatternsToBeBundled` in app.json, an
 * include-list), and a downloaded update plays them from the copy embedded in the binary.
 *
 * That is only safe while the installed binary embeds every clip the update's JavaScript
 * asks for. The runtime version is a fingerprint, and by default the fingerprint sees
 * neither the clips nor the manifest that requires them, so a new clip could ship in an
 * update to a binary that never had it. `fingerprint.config.js` adds both, which turns a
 * clip change into a new runtime version and so a new build.
 *
 * The matching runs through `@expo/cli`'s own `resolveAssetPatternsToBeBundled`, the
 * function `expo export` calls, so the join to the project root and picomatch's rules
 * are the real ones. Probe paths need not exist: matching reads only the path.
 */

import { strict as assert } from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const MOBILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
const app = JSON.parse(readFileSync(path.join(MOBILE, 'app.json'), 'utf8'));

interface Source { type: string; filePath: string }

/** Files under a folder of the mobile app, relative to it. Dot entries are skipped. */
function filesUnder(dir: string): string[] {
  return readdirSync(path.join(MOBILE, dir), { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.')) return [];
    const rel = `${dir}/${entry.name}`;
    return entry.isDirectory() ? filesUnder(rel) : [rel];
  });
}

/** The paths, relative to the mobile app, that `expo export` would leave out of an update. */
function leftOut(files: string[]): string[] {
  const expo = path.dirname(require.resolve('expo/package.json'));
  const cli = path.dirname(require.resolve('@expo/cli/package.json', { paths: [expo] }));
  const { resolveAssetPatternsToBeBundled } = require(path.join(cli, 'build/src/export/exportAssets.js'));
  const assets = files.map((file, i) => ({
    __packager_asset: true, files: [path.join(MOBILE, file)], fileHashes: [`h${i}`], hash: `h${i}`, type: 'x',
  }));
  const kept: Set<string> | undefined = resolveAssetPatternsToBeBundled(MOBILE, app.expo, assets);
  assert.ok(kept, 'app.json sets no expo.updates.assetPatternsToBeBundled, so every asset rides in every update');
  return files.filter((_, i) => !kept.has(`asset_h${i}.x`));
}

/** The fingerprint's extra sources. `require` throws on a missing file, which @expo/fingerprint would swallow. */
function extraSources(): Source[] {
  return require(path.join(MOBILE, 'fingerprint.config.js')).extraSources ?? [];
}

const dirsIn = (sources: Source[]) => sources.filter(s => s.type === 'dir').map(s => s.filePath.replace(/\/?$/, '/'));

test('an update leaves out every daily tutor clip and nothing else', () => {
  const clips = filesUnder('assets/daily-tutors');
  assert.ok(clips.length > 0);
  const elements = path.dirname(require.resolve('@react-navigation/elements/package.json'));
  const icons = readdirSync(path.join(elements, 'lib/module/assets'))
    .map(name => path.relative(MOBILE, path.join(elements, 'lib/module/assets', name)));
  const probes = ['icon.png', 'src/x.png', 'assets/new/x.png', 'assets/daily-tutors-batch-2/x.m4a',
    'assets-rive/x.riv', '../mobile-web/x.png', '../../apps-x/x.png', '../../packages/core/x.png'];
  assert.deepEqual(leftOut([...filesUnder('assets'), ...icons, ...probes]).sort(), clips.sort());
});

test('every file an update leaves out is in the runtime fingerprint', () => {
  const dirs = dirsIn(extraSources());
  const out = leftOut(filesUnder('assets'));
  assert.ok(out.length > 0);
  for (const file of out) {
    assert.ok(dirs.some(dir => file.startsWith(dir)), `${file} is left out of updates but not in the fingerprint`);
  }
});

test('the code that requires a left-out clip is in the runtime fingerprint too', () => {
  const sources = extraSources();
  const dirs = dirsIn(sources);
  const files = new Set(sources.filter(s => s.type === 'file').map(s => s.filePath));
  const code = [...filesUnder('src').filter(f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f)), 'App.tsx'];
  const naming = code.filter(f => dirs.some(dir => readFileSync(path.join(MOBILE, f), 'utf8').includes(dir)));
  assert.ok(naming.length > 0);
  for (const file of naming) assert.ok(files.has(file), `${file} requires left-out clips but is not in the fingerprint`);
});
