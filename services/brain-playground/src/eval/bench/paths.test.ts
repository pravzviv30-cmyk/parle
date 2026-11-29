import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { insideAny } from './paths.ts';

test('a directory inside a repo root, or the root itself, is refused', () => {
  assert.equal(insideAny('/x/Luvani/recordings', ['/x/Luvani']), true);
  assert.equal(insideAny('/x/Luvani', ['/x/Luvani']), true);
  assert.equal(insideAny('/x/Luvani/a/../b', ['/x/Luvani']), true);
});

test('a sibling folder, even with a shared name prefix, is allowed', () => {
  assert.equal(insideAny('/x/luvani-bench/recordings', ['/x/Luvani', '/x/Luvani-worktrees/accuracy-bench']), false);
  assert.equal(insideAny('/x/Luvani-other', ['/x/Luvani']), false);
  assert.equal(insideAny('/x/Luvani/../luvani-bench', ['/x/Luvani']), false);
});

test('on macOS a different-case path into a repo root is refused', () => {
  assert.equal(insideAny('/x/luvani/recordings', ['/x/Luvani'], true), true);
  assert.equal(insideAny('/x/luvani/recordings', ['/x/Luvani'], false), false);
});

test('a symlink that points into a repo root is refused, even with a missing tail', () => {
  const base = mkdtempSync(path.join(tmpdir(), 'bench-paths-'));
  const root = path.join(base, 'Luvani');
  mkdirSync(root);
  symlinkSync(root, path.join(base, 'link'));
  assert.equal(insideAny(path.join(base, 'link', 'recordings', 'new'), [root]), true);
  assert.equal(insideAny(path.join(base, 'elsewhere'), [root]), false);
});
