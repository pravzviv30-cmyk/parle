/**
 * Records the bench lines from the default mic to <dir>/<id>.wav (16 kHz mono).
 *
 *   npm run bench:record -- --dir <outside repo> [--redo <id>] [--only <id,id>]
 *
 * Enter starts, Enter stops; then Enter keeps, r redoes. s skips a line.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { refuseRepoDir } from './paths.ts';

const FFMPEG = '/opt/homebrew/bin/ffmpeg';
const { values } = parseArgs({ options: { dir: { type: 'string' }, redo: { type: 'string' }, only: { type: 'string' } } });
if (!values.dir) {
  console.error('usage: bench:record --dir <path> [--redo <id>] [--only <id,id>]');
  process.exit(1);
}
const dir = path.resolve(values.dir);
refuseRepoDir(dir);
mkdirSync(dir, { recursive: true });

const lines: { id: string; scene: string; tutorSays: string; said: string }[] =
  JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'lines.json'), 'utf8')).lines;
const only = values.only ? new Set(values.only.split(',').map((s) => s.trim())) : null;
const unknown = [...(only ?? [])].filter((id) => !lines.some((l) => l.id === id));
if (unknown.length > 0) {
  console.error(`Not bench lines: ${unknown.join(', ')}`);
  process.exit(1);
}
const rl = createInterface({ input: process.stdin, output: process.stdout });

async function record(file: string): Promise<void> {
  const ff = spawn(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-f', 'avfoundation', '-i', ':default', '-ac', '1', '-ar', '16000', '-y', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  await rl.question('  recording... Enter to stop ');
  ff.stdin.write('q');
  await new Promise((resolve) => ff.on('close', resolve));
}

for (const line of lines) {
  const file = path.join(dir, `${line.id}.wav`);
  if (only !== null && !only.has(line.id)) continue;
  if (existsSync(file) && values.redo !== line.id) continue;
  if (values.redo !== undefined && values.redo !== line.id) continue;
  console.log(`\n[${line.id}] ${line.scene}\n  tutor: ${line.tutorSays}\n  SAY:   ${line.said}`);
  for (;;) {
    const start = (await rl.question('  Enter to record, s to skip ')).trim().toLowerCase();
    if (start === 's') break;
    await record(file);
    const next = (await rl.question('  Enter to keep, r to redo ')).trim().toLowerCase();
    if (next !== 'r') break;
  }
}
rl.close();
console.log(`\nDone. Recordings are in ${dir}`);
