import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const runTs = path.join(path.dirname(fileURLToPath(import.meta.url)), 'run.ts');

/** Runs the bench offline: no key, no --env, so no brain, judge or STT call is made. */
function bench(...args: string[]) {
  return spawnSync(process.execPath, ['--experimental-strip-types', runTs, '--only', 'c01', ...args], { env: { ...process.env, OPENAI_API_KEY: '' }, encoding: 'utf8' });
}

function saved() {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'bench-run-'));
  mkdirSync(path.join(tmp, 'in'));
  const input = path.join(tmp, 'in', 'results.json');
  const stt = { flux: { text: "Je voudrais un café, s'il vous plaît.", confidence: null, ms: 1, wer: 0, werStrict: 0, span: null } };
  writeFileSync(input, JSON.stringify({ providers: ['flux'], results: [{ id: 'c01', stt }] }));
  return { tmp, input };
}

test('--from-results into a folder that does not exist yet creates it and writes the report', () => {
  const { tmp, input } = saved();
  const r = bench('--dir', path.join(tmp, 'out-new'), '--from-results', input);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(path.join(tmp, 'out-new', 'report.md')));
});

test('--from-results refuses a --dir that is the input folder, by name or through a link', () => {
  const { tmp, input } = saved();
  const before = readFileSync(input);
  symlinkSync(path.join(tmp, 'in'), path.join(tmp, 'alias'));
  for (const dir of [path.join(tmp, 'in'), path.join(tmp, 'alias')]) {
    const r = bench('--dir', dir, '--from-results', input);
    assert.equal(r.status, 1, `${dir}: ${r.stderr}`);
    assert.match(r.stderr, /would overwrite/);
    assert.deepEqual(readFileSync(input), before);
  }
});

test('--repeat pools brain runs over saved transcripts and is refused without --from-results', () => {
  const { tmp, input } = saved();
  const refused = bench('--dir', path.join(tmp, 'rec'), '--repeat', '3');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /--repeat needs --from-results/);
  const r = bench('--dir', path.join(tmp, 'pooled'), '--from-results', input, '--repeat', '3', '--configs', 'gate');
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(path.join(tmp, 'pooled', 'report.md'), 'utf8'), /## Done-when bars \(pooled over 3 brain runs\)/);
});

test('the bench runs on a recordings folder that holds only some of the lines', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'bench-subset-'));
  writeFileSync(path.join(tmp, 'c01.wav'), Buffer.alloc(44));
  const r = spawnSync(process.execPath, ['--experimental-strip-types', runTs, '--dir', tmp, '--providers', 'flux'], { env: { ...process.env, OPENAI_API_KEY: '', DEEPGRAM_API_KEY: '' }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(readFileSync(path.join(tmp, 'report.md'), 'utf8'), /^1 lines \(0 error, 1 control\)/m);
});
