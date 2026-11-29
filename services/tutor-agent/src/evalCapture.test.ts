// Needs git and a checkout of this repo: the refusals are measured against the
// real worktree and the main checkout it shares a git store with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { evalCaptureFromEnv, repoRoots } from './evalCapture.ts';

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
