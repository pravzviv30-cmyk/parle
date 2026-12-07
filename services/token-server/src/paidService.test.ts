import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PaidAdmissionError } from '../../shared/paidAdmission.ts';
import { paidService, validatePaidTutorCall } from './paidService.ts';

// The two guards on paid work that this server runs with the service role: the
// allow-list for the DB-key-free tutor worker (/agent/paid) and the one call
// that may skip reservation (phrase audio read from this project's database).

const USER = '11111111-1111-4111-8111-111111111111';
const SESSION = '22222222-2222-4222-8222-222222222222';
const NONCE = '33333333-3333-4333-8333-333333333333';
const AUTH_SESSION = '44444444-4444-4444-8444-444444444444';
const QUOTE = '55555555-5555-4555-8555-555555555555';
const SHA = 'a'.repeat(64);

const resumeCall = () => ({ name: 'resume_paid_tutor_v1', args: { p_user_id: USER, p_session_id: SESSION, p_claim_nonce: NONCE } });
const claimCall = () => ({
  name: 'claim_paid_effect_v1',
  args: {
    p_user_id: USER, p_operation_id: SESSION, p_effect_id: NONCE, p_component_key: 'tts', p_configuration_sha256: SHA,
    p_quantities: { inputBytes: 0, outputTokens: 0, audioMillis: 0, textBytes: 10 }, p_max_provider_attempts: 1,
    p_context: { kind: 'tutor', sessionId: SESSION },
  },
});
const refused = (value: Record<string, unknown>, reason = 'invalid-context') =>
  assert.throws(() => validatePaidTutorCall(value), (error: unknown) => error instanceof PaidAdmissionError && error.reason === reason);

test('the agent paid call accepts the resume and claim shapes it names', () => {
  for (const call of [resumeCall(), claimCall()]) {
    const checked = validatePaidTutorCall(call);
    assert.equal(checked.name, call.name);
    assert.deepEqual(checked.args, call.args);
    assert.equal(checked.userId, USER);
  }
});

test('the agent paid call refuses a body with a key beside name and args', () => {
  refused({ ...resumeCall(), userId: USER });
  refused({ name: 'resume_paid_tutor_v1' });
});

test('the agent paid call refuses any RPC name but resume and claim', () => {
  for (const name of ['reserve_paid_operation_v1', 'paid_admission_schema_v1', 'settle_paid_operation_v1', '', 'RESUME_PAID_TUTOR_V1']) {
    // With either allowed call's args, so only the name can refuse it.
    refused({ ...resumeCall(), name });
    refused({ ...claimCall(), name });
  }
});

test('the agent paid call refuses args that are missing, extra or not an object', () => {
  for (const args of [null, [], 'p_user_id', 7]) refused({ name: 'resume_paid_tutor_v1', args });
  const { p_claim_nonce: _dropped, ...missing } = resumeCall().args;
  refused({ name: 'resume_paid_tutor_v1', args: missing });
  refused({ name: 'resume_paid_tutor_v1', args: { ...resumeCall().args, p_operation_id: SESSION } });
  // The right number of keys, one of them the wrong key.
  refused({ name: 'resume_paid_tutor_v1', args: { ...missing, p_operation_id: SESSION } });
  // A claim's keys are not a resume's, and the other way round.
  refused({ name: 'claim_paid_effect_v1', args: resumeCall().args });
  refused({ name: 'resume_paid_tutor_v1', args: claimCall().args });
});

test('the agent paid call refuses a user id that is not a UUID', () => {
  // [USER] reads as a UUID once a regex turns it into a string.
  for (const id of ['not-a-uuid', '', USER.replace(/-/g, ''), `${USER}0`, 42, [USER]]) {
    refused({ name: 'resume_paid_tutor_v1', args: { ...resumeCall().args, p_user_id: id } });
  }
});

test('the agent paid claim refuses a context that is not a tutor session', () => {
  for (const context of [{ kind: 'api', authSessionId: AUTH_SESSION, operationId: SESSION }, { kind: 'practice' }, null, 'tutor']) {
    refused({ name: 'claim_paid_effect_v1', args: { ...claimCall().args, p_context: context } });
  }
});

test('the agent paid route checks the agent secret before it validates, and calls only the validated RPC', () => {
  // A source-text pin by design: the route lives inside the server's request handler, which no test can call.
  const source = readFileSync(new URL('./server.ts', import.meta.url), 'utf8');
  const start = source.indexOf("url.pathname==='/agent/paid'");
  assert.ok(start > 0, 'the /agent/paid route is where this test expects it');
  const route = source.slice(start, source.indexOf('\n    }\n', start));
  const at = (needle: string) => {
    const index = route.indexOf(needle);
    assert.ok(index >= 0, `${needle} is in the route`);
    return index;
  };
  assert.ok(at('agentDebitAllowed(AGENT_SECRET') < at('if(!paid)'));
  assert.ok(at('if(!paid)') < at('validatePaidTutorCall('));
  assert.ok(at('validatePaidTutorCall(') < at('paid.rpc('));
  assert.match(route, /paid\.rpc\(call\.name,call\.args,signal\)/);
});

const DB = 'https://project.supabase.co';
const RESERVE = `${DB}/rest/v1/rpc/reserve_paid_operation_v1`;
const env = {
  SUPABASE_URL: DB,
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-key',
  LUVANI_PAID_QUOTE_BINDINGS: JSON.stringify({
    'phrase-audio': { quoteId: QUOTE, configurationSha256: SHA },
    'api-score': { quoteId: QUOTE, configurationSha256: SHA },
  }),
};
const user = { ok: true, userId: USER, authSessionId: AUTH_SESSION } as never;

/** Records every request. The reserve RPC answers 503, so a reserved call stops at admission. */
function network() {
  const seen: { url: string; init: RequestInit | undefined }[] = [];
  const request = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    seen.push({ url, init });
    return url === RESERVE ? new Response('{}', { status: 503 }) : new Response('audio', { status: 200 });
  }) as typeof fetch;
  return { seen, request, reserves: () => seen.filter((call) => call.url === RESERVE).length };
}

test('phrase audio from the project database skips reservation and refuses redirects', async () => {
  const net = network();
  const transport = paidService(env, net.request).apiTransport(user, 'phrase-audio', new AbortController().signal);
  const target = `${DB}/rest/v1/phrase_audio?id=eq.1`;
  const response = await transport(target, { method: 'GET' });
  assert.equal(response.status, 200);
  assert.equal(net.reserves(), 0);
  assert.deepEqual(net.seen.map((call) => call.url), [target]);
  assert.equal(net.seen[0]!.init?.redirect, 'error');
});

test('phrase audio to any other host or database path is reserved first', async () => {
  for (const target of [
    'https://api.elevenlabs.io/v1/text-to-speech/voice',
    `${DB}/functions/v1/phrase-audio`,
    `${DB}/storage/v1/object/phrase.mp3`,
    'https://project.supabase.co.attacker.test/rest/v1/phrase_audio',
    'http://project.supabase.co/rest/v1/phrase_audio',
  ]) {
    const net = network();
    const transport = paidService(env, net.request).apiTransport(user, 'phrase-audio', new AbortController().signal);
    await assert.rejects(transport(target, { method: 'GET' }), PaidAdmissionError, target);
    assert.equal(net.reserves(), 1, target);
    assert.ok(!net.seen.some((call) => call.url === target), `${target} was not fetched unreserved`);
  }
});

test('a database call for any activity but phrase audio is reserved first', async () => {
  const net = network();
  const transport = paidService(env, net.request).apiTransport(user, 'api-score', new AbortController().signal);
  const target = `${DB}/rest/v1/phrase_audio?id=eq.1`;
  await assert.rejects(transport(target, { method: 'GET' }), PaidAdmissionError);
  assert.equal(net.reserves(), 1);
  assert.ok(!net.seen.some((call) => call.url === target));
});

test('one api transport reserves once however many calls it makes', async () => {
  const net = network();
  const transport = paidService(env, net.request).apiTransport(user, 'phrase-audio', new AbortController().signal);
  for (let i = 0; i < 3; i += 1) await assert.rejects(transport('https://api.elevenlabs.io/v1/text-to-speech/voice', {}), PaidAdmissionError);
  assert.equal(net.reserves(), 1);
});

test('an api transport without an auth session is refused', () => {
  const service = paidService(env, network().request);
  assert.throws(
    () => service.apiTransport({ ok: true, userId: USER } as never, 'phrase-audio', new AbortController().signal),
    (error: unknown) => error instanceof PaidAdmissionError && error.reason === 'inactive-owner',
  );
});

test('the paid service refuses to start without the database URL and service key', () => {
  assert.throws(() => paidService({ ...env, SUPABASE_URL: '' }), PaidAdmissionError);
  assert.throws(() => paidService({ ...env, SUPABASE_SERVICE_ROLE_KEY: '' }), PaidAdmissionError);
});
