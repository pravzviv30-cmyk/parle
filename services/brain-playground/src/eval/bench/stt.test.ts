import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ok } from './stt.ts';

test('a vendor error result carries only the provider and HTTP status, never the body', async () => {
  const res = new Response('{"error":"Invalid key sk-proj-****abcd"}', { status: 401 });
  await assert.rejects(ok(res, 'nova-3'), (error: Error) => {
    assert.equal(error.message, 'nova-3 401');
    return true;
  });
});
