// Needs git and a checkout of this repo: the refusals are measured against the
// real worktree and the main checkout it shares a git store with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { evalCaptureFromEnv, repoRoots, type EvalTurnRecord } from './evalCapture.ts';
import { UNSIGNED_SESSION_ID } from './tutor.ts';

test('eval capture refuses to run in production or write inside a checkout', async t => {
  const outside = mkdtempSync(path.join(tmpdir(), 'luvani-eval-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const lines: string[] = [];
  const log = (line: string) => lines.push(line);

  assert.equal(evalCaptureFromEnv({}, log), null, 'off unless the dir is set');
  assert.equal(lines.length, 0, 'off is silent');

  assert.equal(evalCaptureFromEnv({ LUVANI_EVAL_CAPTURE_DIR: outside, NODE_ENV: 'production', LUVANI_LOCAL_DEVELOPMENT: '1' }, log), null);
  assert.equal(lines.length, 1);
  assert.match(lines[0]!, /production/);

  const [worktree, main] = repoRoots();
  const link = path.join(outside, 'link-to-checkout');
  symlinkSync(worktree!, link);
  const inside = [
    path.join(worktree!, 'eval-out'),
    path.join(main!, 'eval-out'),
    'eval-out', // relative to the test's cwd, which is inside the checkout
    path.join(link, 'eval-out'), // a link into the checkout, as ~/Documents/StartUps is
  ];
  for (const dir of inside) {
    lines.length = 0;
    assert.equal(evalCaptureFromEnv({ LUVANI_EVAL_CAPTURE_DIR: dir, LUVANI_LOCAL_DEVELOPMENT: '1' }, log), null, dir);
    assert.equal(lines.length, 1, dir);
    assert.match(lines[0]!, /inside a checkout/);
    assert.equal(existsSync(path.resolve(dir)), false, `${dir} must not be created`);
  }

  lines.length = 0;
  const allowed = evalCaptureFromEnv({ LUVANI_EVAL_CAPTURE_DIR: outside, NODE_ENV: 'development', LUVANI_LOCAL_DEVELOPMENT: '1' }, log);
  assert.ok(allowed);
  await allowed.flushed();
  assert.equal(lines.length, 1);
  assert.match(lines[0]!, /writing/);
});

test('eval capture refuses to run unless the agent is in local development', async t => {
  const outside = mkdtempSync(path.join(tmpdir(), 'luvani-eval-'));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const lines: string[] = [];
  const log = (line: string) => lines.push(line);
  for (const flag of [undefined, '0', 'true']) {
    lines.length = 0;
    assert.equal(evalCaptureFromEnv({ LUVANI_EVAL_CAPTURE_DIR: outside, LUVANI_LOCAL_DEVELOPMENT: flag }, log), null, String(flag));
    assert.equal(lines.length, 1);
    assert.match(lines[0]!, /refused: not local development/);
  }
  const allowed = evalCaptureFromEnv({ LUVANI_EVAL_CAPTURE_DIR: outside, LUVANI_LOCAL_DEVELOPMENT: '1' }, () => {});
  assert.ok(allowed);
  await allowed.flushed();
});

test('eval capture refuses a checkout path spelled in another case on macOS', { skip: process.platform !== 'darwin' }, () => {
  const [worktree] = repoRoots();
  // macOS volumes are case-insensitive: /users/... is the same folder as /Users/...
  const swapped = worktree!.replace(/[a-z]/i, (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()));
  const dir = path.join(swapped, 'zz-cap');
  const lines: string[] = [];
  assert.equal(evalCaptureFromEnv({ LUVANI_EVAL_CAPTURE_DIR: dir, LUVANI_LOCAL_DEVELOPMENT: '1' }, (l) => lines.push(l)), null);
  assert.match(lines[0] ?? '', /inside a checkout/);
  assert.equal(existsSync(path.join(worktree!, 'zz-cap')), false);
});

test('eval capture finds the checkout once per process', () => {
  assert.equal(repoRoots(), repoRoots(), 'two git spawns per conversation is the cost this avoids');
});

test('an unsigned session gets a file of its own per conversation', async t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'luvani-eval-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { LUVANI_EVAL_CAPTURE_DIR: dir, LUVANI_LOCAL_DEVELOPMENT: '1' };
  const record = (sessionId: string) => ({ v: 1, sessionId, verdicts: [] }) as unknown as EvalTurnRecord;
  const first = evalCaptureFromEnv(env, () => {})!;
  const second = evalCaptureFromEnv(env, () => {})!;
  first.append(record(UNSIGNED_SESSION_ID));
  first.append(record(UNSIGNED_SESSION_ID));
  second.append(record(UNSIGNED_SESSION_ID));
  second.append(record('6f1c2a9e-0000-4000-8000-00000000e7a1'));
  await first.flushed(); await second.flushed();
  const files = readdirSync(dir).sort();
  assert.equal(files.length, 3, files.join(' '));
  assert.ok(files.includes('6f1c2a9e-0000-4000-8000-00000000e7a1.jsonl'), 'a signed id keeps its own name');
  assert.equal(files.filter((f) => f.startsWith(`${UNSIGNED_SESSION_ID}-`)).length, 2);
});
