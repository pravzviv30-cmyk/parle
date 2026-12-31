// Expo 57 asks for globStream when finding a single file. glob 15 removed
// streams. Adapt its lazy iterator, keeping Expo's abort and error handlers.
// Remove this when the installed CLI no longer uses globStream.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const expo = fileURLToPath(new URL('../node_modules/expo/package.json', import.meta.url));
if (!existsSync(expo)) process.exit(0); // Backend-only install.

const cli = createRequire(expo).resolve('@expo/cli/package.json');
const { version } = JSON.parse(readFileSync(cli, 'utf8'));
if (version !== '57.0.34') process.exit(0);

const file = join(dirname(cli), 'build/src/utils/glob.js');
const source = readFileSync(file, 'utf8');
const before = `(0, _glob().globStream)(pattern, {
            ...options,
            signal: controller.signal
        })`;
const after = 'require("node:stream").Readable.from(_glob().globIterate(pattern, { ...options, signal: controller.signal }))';
if (source.includes(after)) process.exit(0);
if (source.split(before).length !== 2) throw new Error('Expo CLI file search changed. Review the glob patch.');
writeFileSync(file, source.replace(before, after));
