import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { agentDebitAllowed } from './agentAuth.ts';
import { MemoryRateLimiter, RATE_LIMITS, privateSignal, type RateLimitRule } from './rateLimit.ts';

// F1617: the tutor's heartbeat is the API's only steady traffic. It runs the real heartbeat
// branch and the real withinLimits from server.ts, with stand-ins for the world around them.
const source = readFileSync(new URL('./server.ts', import.meta.url), 'utf8');
const limitsStart = source.indexOf('async function withinLimits(');
const limitsEnd = source.indexOf('\n}\n', limitsStart) + 2;
const branchStart = source.indexOf("    if (req.method === 'POST' && url.pathname === '/agent/heartbeat') {");
const branchEnd = source.indexOf("if(req.method==='POST' && url.pathname==='/agent/paid')", branchStart);
assert.ok(limitsStart > 0 && limitsEnd > limitsStart && branchStart > 0 && branchEnd > branchStart);
const js = stripTypeScriptTypes(`${source.slice(limitsStart, limitsEnd)}\nasync function branch() {${source.slice(branchStart, branchEnd)}}`);
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const SECRET = 'fixture-agent-secret';
const WORKER = '6f1c2a3b-4d5e-4f60-8a1b-2c3d4e5f6a7b';

function harness({ heartbeatLimit = RATE_LIMITS.heartbeatIp.limit }: { heartbeatLimit?: number } = {}) {
  let sharedCalls = 0;
  let workerCalls = 0;
  const rpcCalls: [string, Record<string, unknown>][] = [];
  const worker = new MemoryRateLimiter();
  async function call(presented: unknown = SECRET) {
    const response = { status: 0, body: {} as unknown };
    const world = {
      req: { method: 'POST', headers: { 'x-luvani-agent': presented } },
      url: { pathname: '/agent/heartbeat' },
      res: {},
      json: (_res: unknown, status: number, body: unknown) => { response.status = status; response.body = body; },
      AGENT_SECRET: SECRET,
      agentDebitAllowed,
      // The shared limiter is Upstash in every deployment: here it is down, as on 2026-12-17.
      rateLimiter: { consume: async () => { sharedCalls += 1; throw new Error('distributed rate limiter returned 400'); } },
      workerLimiter: { consume: (rule: RateLimitRule, signal: string) => { workerCalls += 1; return worker.consume(rule, signal); } },
      privateSignal,
      rateLimitSalt: 'fixture-salt',
      RATE_LIMITS: { ...RATE_LIMITS, heartbeatIp: { ...RATE_LIMITS.heartbeatIp, limit: heartbeatLimit } },
      ipCheck: (_req: unknown, rule: RateLimitRule) => [rule, 'ip', '203.0.113.7'] as const,
      readJson: async () => ({ role: 'tutor', workerId: WORKER, ready: true }),
      tutorSessions: { rpc: async (name: string, args: Record<string, unknown>) => { rpcCalls.push([name, args]); return { published: true }; } },
      sessionIdPattern: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    };
    await new AsyncFunction(...Object.keys(world), `${js}\nreturn branch();`)(...Object.values(world));
    return response;
  }
  return { call, rpcCalls, shared: () => sharedCalls, worker: () => workerCalls };
}

test('a tutor heartbeat is recorded while the shared limiter is down', async () => {
  const h = harness();
  const response = await h.call();
  assert.equal(response.status, 200);
  assert.deepEqual(h.rpcCalls, [['publish_backend_heartbeat_v1', { p_role: 'tutor', p_worker_id: WORKER, p_ready: true }]]);
});

test('the worker limit still refuses a flood from one address', async () => {
  const h = harness({ heartbeatLimit: 1 });
  assert.equal((await h.call()).status, 200);
  const flooded = await h.call();
  assert.equal(flooded.status, 429);
  assert.equal(h.rpcCalls.length, 1, 'a refused heartbeat writes nothing');
  assert.equal(h.worker(), 2);
  assert.equal(h.shared(), 0, 'the heartbeat never spends a shared Redis command');
});

test('a heartbeat without the agent secret is refused before any limiter', async () => {
  const h = harness();
  for (const presented of [null, 'not-the-secret', [SECRET, SECRET]]) {
    assert.equal((await h.call(presented)).status, 401);
  }
  assert.equal(h.worker(), 0);
  assert.equal(h.shared(), 0);
  assert.equal(h.rpcCalls.length, 0);
});

test('the worker heartbeat is limited in process, never through the shared Redis', () => {
  assert.match(source, /\nconst workerLimiter = new MemoryRateLimiter\(\);\n/);
  const branch = source.slice(branchStart, branchEnd);
  assert.match(branch, /withinLimits\(req, res, \[ipCheck\(req, RATE_LIMITS\.heartbeatIp\)\], workerLimiter\)/);
  assert.doesNotMatch(branch, /rateLimiter/);
});
