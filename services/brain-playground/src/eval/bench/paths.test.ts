import assert from 'node:assert/strict';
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
