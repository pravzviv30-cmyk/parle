import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PaidAdmissionError } from '../../shared/paidAdmission.ts';
import { resumePaidRuntime } from './paidRuntime.ts';

// The worker holds no database key: it reaches paid admission only through the
// token server's /agent/paid route, signed with its agent secret. These guards
// decide where that secret may be sent.

const USER = '11111111-1111-4111-8111-111111111111';
const SESSION = '22222222-2222-4222-8222-222222222222';
const NONCE = '33333333-3333-4333-8333-333333333333';
const SECRET = 's'.repeat(32);

const lifecycle = () => ({
  signal: new AbortController().signal,
  paidIdentity: () => ({ userId: USER, sessionId: SESSION, claimNonce: NONCE }),
  assertActive: () => {},
}) as never;

function network(status = 503, body = '{}') {
  const seen: { url: string; init: RequestInit | undefined }[] = [];
  const request = (async (input: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(input), init });
    return new Response(body, { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { seen, request };
}

const unavailable = (error: unknown) => error instanceof PaidAdmissionError && error.reason === 'admission-unavailable';

test('the paid runtime refuses a token server that is not plain https', async () => {
  for (const url of [
    'http://tokens.example', 'https://worker:pw@tokens.example', 'https://worker@tokens.example',
    'https://:pw@tokens.example', 'https://tokens.example/?route=1', 'https://tokens.example/#paid',
  ]) {
    const net = network();
    await assert.rejects(resumePaidRuntime(lifecycle(), { TOKEN_SERVER_URL: url, LUVANI_AGENT_SECRET: SECRET }, net.request), PaidAdmissionError, url);
    assert.equal(net.seen.length, 0, `${url} was never asked`);
  }
  await assert.rejects(resumePaidRuntime(lifecycle(), { LUVANI_AGENT_SECRET: SECRET }, network().request));
});

test('the paid runtime refuses an agent secret shorter than 32 characters', async () => {
  for (const secret of [undefined, '', 's'.repeat(31)]) {
    const net = network();
    await assert.rejects(resumePaidRuntime(lifecycle(), { TOKEN_SERVER_URL: 'https://tokens.example', LUVANI_AGENT_SECRET: secret }, net.request), PaidAdmissionError);
    assert.equal(net.seen.length, 0);
  }
});

test('the paid runtime asks only the token server agent paid route, with the agent secret', async () => {
  const net = network();
  await assert.rejects(
    resumePaidRuntime(lifecycle(), { TOKEN_SERVER_URL: 'https://tokens.example//', LUVANI_AGENT_SECRET: SECRET }, net.request),
    unavailable,
  );
  assert.equal(net.seen.length, 1);
  const [call] = net.seen;
  assert.equal(call!.url, 'https://tokens.example/agent/paid');
  assert.equal(call!.init?.method, 'POST');
  assert.equal((call!.init?.headers as Record<string, string>)['x-luvani-agent'], SECRET);
  assert.deepEqual(JSON.parse(String(call!.init?.body)), {
    name: 'resume_paid_tutor_v1',
    args: { p_user_id: USER, p_session_id: SESSION, p_claim_nonce: NONCE },
  });
});

test('the paid runtime treats any answer but 200 as unavailable', async () => {
  // A readable body behind a non-200 must not reach the reservation decoder.
  for (const status of [201, 204, 401, 503]) {
    const net = network(status, status === 204 ? '' : JSON.stringify({ activity: 'lesson', replayed: true }));
    await assert.rejects(
      resumePaidRuntime(lifecycle(), { TOKEN_SERVER_URL: 'https://tokens.example', LUVANI_AGENT_SECRET: SECRET }, net.request),
      unavailable,
      String(status),
    );
  }
});
