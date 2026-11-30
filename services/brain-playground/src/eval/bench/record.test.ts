import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const recordTs = path.join(path.dirname(fileURLToPath(import.meta.url)), 'record.ts');

/** Answers s (skip) at each prompt, so no microphone or ffmpeg is used. */
function recorder(...args: string[]): Promise<{ status: number | null; stdout: string; stderr: string }> {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'bench-record-'));
  const child = spawn(process.execPath, ['--experimental-strip-types', recordTs, '--dir', dir, ...args]);
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d: Buffer) => {
    stdout += d;
    if (d.toString().includes('s to skip')) child.stdin.write('s\n');
  });
  child.stderr.on('data', (d: Buffer) => { stderr += d; });
  return new Promise((resolve) => child.on('close', (status) => resolve({ status, stdout, stderr })));
}

test('--only offers just the listed lines, in sheet order', async () => {
  const r = await recorder('--only', 'x01, c05');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual([...r.stdout.matchAll(/^\[(\w+)\]/gm)].map((m) => m[1]), ['c05', 'x01']);
});

test('--only refuses an id that is not a bench line', async () => {
  const r = await recorder('--only', 'c05,zz99');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /zz99/);
});
