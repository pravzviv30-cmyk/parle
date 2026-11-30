import { test } from 'node:test';
import assert from 'node:assert/strict';

import { onSpokenList } from '../index.ts';

test('onSpokenList is exported from the package index and matches only authored spoken pairs', () => {
  assert.equal(onSpokenList({ quote: 'Je ne sais pas', better: "J'sais pas", betterWritten: null }), true);
  assert.equal(onSpokenList({ quote: 'très bien', better: 'super', betterWritten: null }), false);
});
