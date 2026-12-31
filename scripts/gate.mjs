#!/usr/bin/env node
/**
 * The bar.
 *
 * A loop that grades its own homework needs a grader it cannot argue with. This is it:
 * every check either passes or fails on a number, a file, or a test title — never on a
 * judgement. `npm run loop` reads the failures out of `--json` and re-prompts itself
 * until this exits 0.
 *
 * Checks, in order:
 *   1. typecheck across every workspace
 *   2. tests: zero failures, and no workspace below its recorded floor
 *   3. hygiene: nothing focused with .only, nothing newly skipped
 *   4. secrets: no credential shape in any file git is carrying
 *   5. agents: the model pins the loops depend on are still in place
 *   6. the goal: docs/KNOWN_ISSUES.md has no open P0/P1, and every ticked box names a
 *      test that actually ran and actually passed
 *
 * Check 6 is the one that matters. Without it the loop can declare victory by editing a
 * checkbox; with it, the only way to tick a box is to make a named test pass.
 *
 * `--fast` answers a different question: **is this commit malformed?** It runs only the
 * checks that read files rather than running them, so `.githooks/pre-commit` can be
 * instant. Two things it deliberately does not check:
 *
 *   - an open P0 or P1, because /forge files its ledger entries *before* the work. A red
 *     ledger is the expected state mid-build, and a hook that refused it would make the
 *     whole forge workflow uncommittable.
 *   - whether a ticked box names a passing test, because no test ran to name.
 *
 * Both are the full gate's job, at push time. Fast mode is a smoke alarm, not the bar.
 *
 * The secret scan is in fast mode on purpose. It reads files rather than running them, it
 * costs about a quarter of a second on this tree, and a leaked key is the one mistake that
 * is unrecoverable once the commit exists — the fast hook is the last moment it is cheap.
 *
 * `--audit` is a third mode, and the only one that touches the network, which is why it is
 * not part of `npm run gate`: the bar has to be the same offline and on a plane. CI runs it
 * as its own step via `npm run audit:ci`. It reads the advisory decisions recorded under
 * `luvani.dependencyAudit` in package.json and refuses any high or critical advisory that is
 * not among them — and equally refuses an acceptance whose advisory has since gone away, so
 * the record cannot rot into a list of stale excuses.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { passingTestTitles } from './gateReporter.mjs';
import { auditSummary, evaluateAudit } from './dependencyAudit.mjs';
import { suiteSummary, suiteProblems, VERIFIED_BY, malformedVerifiedBy, isTestFile, focusProblems, unrunTestFiles, REQUIRED_COMMANDS, guardWiringProblems, PROOF_FLOOR_KEY, workspaceKeys, belowFloor, trackedTestFiles } from './gateChecks.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FLOORS_PATH = path.join(ROOT, 'scripts', 'gate.floors.json');
const LEDGER_PATH = path.join(ROOT, 'docs', 'KNOWN_ISSUES.md');
const MANIFEST_PATH = path.join(ROOT, 'package.json');
const SECRET_SCANNER = path.join(ROOT, 'services', 'token-server', 'src', 'secretScan.ts');

// Hooks export repository-local Git selectors. The gate owns ROOT; its tests
// also create unrelated fixture repositories. Let each Git child resolve from
// its explicit cwd, rather than reinitializing or scanning the caller's repo.
// This affects only the gate process and children, never the parent push.
for (const key of execFileSync('git', ['rev-parse', '--local-env-vars'], {
  cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
}).trim().split('\n')) {
  if (key) delete process.env[key];
}

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const bless = args.includes('--bless');
// Skips the two checks that run code rather than reading it. See the header.
const fast = args.includes('--fast');
// The one mode that needs a network. Its own entry point, never part of the bar.
const auditOnly = args.includes('--audit');

/** @type {{check: string, detail: string}[]} */
const failures = [];
const fail = (check, detail) => failures.push({ check, detail });

function run(command, commandArgs, options = {}) {
  try {
    const stdout = execFileSync(command, commandArgs, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
      ...options,
    });
    return { code: 0, out: stdout };
  } catch (err) {
    const out = `${err.stdout ?? ''}${err.stderr ?? ''}`;
    return { code: typeof err.status === 'number' ? err.status : 1, out };
  }
}

// --------------------------------------------------------------- 0. the audit
//
// Not a check in the list above, and deliberately not reachable from `npm run gate`. It
// needs the registry, and a bar that only holds when the network does is not a bar.
//
// The shape: npm audit reports a row per affected package, but most of those rows are
// dependants that merely inherit somebody else's advisory. A row is a *root* when its
// `via` array carries an advisory object rather than only package names, and roots are the
// only thing a person can actually make a decision about. So the record in package.json is
// keyed on roots, and this refuses a high or critical root that nobody has decided about.

if (auditOnly) {
  const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
  const record = manifest.luvani?.dependencyAudit;
  const decided = record?.advisories ?? [];

  if (!Array.isArray(record?.advisories)) {
    console.error('audit: package.json has no luvani.dependencyAudit.advisories, so nothing has been decided.');
    process.exit(1);
  }

  /** npm audit exits non-zero whenever it finds anything, so the exit code is not the signal. */
  let raw;
  try {
    raw = execFileSync('npm', ['audit', '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
      // stderr is dropped rather than merged: it carries progress noise that would not parse.
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (err) {
    raw = typeof err.stdout === 'string' ? err.stdout : '';
  }

  let report;
  try {
    report = JSON.parse(raw);
  } catch {
    console.error('audit: npm audit produced no parsable report — treat this as a failure, not as a clean tree.');
    process.exit(1);
  }
  if (!report || typeof report.vulnerabilities !== 'object') {
    console.error('audit: npm audit reported no vulnerabilities object. Not the same as no vulnerabilities.');
    process.exit(1);
  }

  const lock = JSON.parse(readFileSync(path.join(ROOT, 'package-lock.json'), 'utf8'));
  const { problems, accepted } = evaluateAudit(record, lock, report);
  const totals = report.metadata?.vulnerabilities ?? {};
  if (problems.length === 0) {
    console.log(auditSummary(totals, accepted));
    process.exit(0);
  }
  console.error(`audit: ${problems.length} unaccepted finding${problems.length === 1 ? '' : 's'}\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

// ---------------------------------------------------------------- 1. typecheck

if (!fast) {
  const typecheck = run('npm', ['run', 'typecheck']);
  if (typecheck.code !== 0) {
    const errors = typecheck.out
      .split('\n')
      .filter((l) => /error TS\d+/.test(l))
      .slice(0, 20);
    fail('typecheck', errors.length ? errors.join('\n') : typecheck.out.slice(-2000));
  }
}

// -------------------------------------------------------------------- 2. tests

const floors = JSON.parse(readFileSync(FLOORS_PATH, 'utf8'));
/** Every test title that ran and passed, across every workspace. */
const passed = new Set();
/** @type {Record<string, {tests: number, pass: number, fail: number}>} */
const counts = {};

for (const pkg of fast ? [] : workspaceKeys(floors)) {
  const result = run('npm', ['test', `--workspace=${pkg}`], { env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --test-reporter=${path.join(ROOT, 'scripts/gateReporter.mjs')}` } });
  const { tests, pass, fail: failed } = suiteSummary(result.out);
  for (const problem of suiteProblems(pkg, result)) fail('tests', problem);
  if (tests === null || failed === null) continue;
  counts[pkg] = { tests, pass: pass ?? 0, fail: failed };

  // A suite that never loads takes its whole file with it and still exits 0. The count
  // floor is the only thing that notices — see CLAUDE.md on worktrees.
  if (tests < floors[pkg]) {
    fail('tests', `${pkg}: ${tests} tests ran, floor is ${floors[pkg]}. A suite is missing, not merely failing.`);
  }

  for (const title of passingTestTitles(result.out)) passed.add(title);
}

// ------------------------------------------------------- disposable SQL proofs
// Mandatory full-gate checks. Never connect to Supabase or trust a temporary
// module override; CI installs the exact root development dependency lock.
const databaseProofs = [];
let releaseProviderProofTests = 0;
if (!fast) {
  const migrationCount = readdirSync(path.join(ROOT, 'supabase', 'migrations')).filter(file => file.endsWith('.sql')).length;
  const proofEnvironment = { ...process.env, PGLITE_MODULE: '' };
  for (const script of ['verifyDataBoundaries.mjs', 'verifyTutorSessions.mjs', 'verifyPrivacyJobs.mjs','verifyAccountExport.mjs','verifySessionDetails.mjs','verifyFriendsLaunch.mjs','verifyPaidAdmission.mjs','verifyConversationLibrary.mjs','verifyPracticeCompletion.mjs']) {
    const result = run(process.execPath, ['--experimental-strip-types', path.join(ROOT, 'scripts', script)], {
      env: proofEnvironment, timeout: 120_000,
    });
    let replayed = null;
    if (['verifyDataBoundaries.mjs','verifyFriendsLaunch.mjs'].includes(script)) {
      replayed = Number(result.out.match(/PASS: all (\d+) migrations/)?.[1] ?? NaN);
    } else if (['verifyPrivacyJobs.mjs','verifyPaidAdmission.mjs','verifyConversationLibrary.mjs','verifyPracticeCompletion.mjs'].includes(script)) {
      replayed = Number(result.out.match(/PASS:? all (\d+) migrations/)?.[1] ?? NaN);
    } else {
      try { const proof = JSON.parse(result.out.slice(result.out.indexOf('{'), result.out.lastIndexOf('}') + 1)); if (['PASS','pass'].includes(proof.status) && (Array.isArray(proof.proofGroups)?proof.proofGroups.length>0:proof.proofGroups>0)) replayed = proof.migrationCount; } catch { /* refusal below */ }
    }
    if (result.code !== 0 || replayed !== migrationCount || migrationCount === 0) {
      fail('database proofs', `${script}: must successfully replay all ${migrationCount} migrations.\n${result.out.slice(-2000)}`);
    } else { databaseProofs.push({ script, migrationCount: replayed }); }
  }
}

const tempoRelayTests = ['coach', 'relay', 'speech', 'tutor'].map(name => `apps/tempo-ios/AskEcho/${name}.test.mjs`);
const releaseProofTests=[...tempoRelayTests,'scripts/session.test.mjs','scripts/svgSelector.test.mjs','services/shared/paidExecution.test.ts','services/shared/lessonScoringQuote.test.ts','scripts/verifyPaidAdapters.test.mjs','scripts/loop.test.mjs','scripts/jev.test.mjs','scripts/ttsBlindCheck.test.mjs','scripts/liveTurnMilestones.test.mjs','scripts/speechRatings.test.mjs','scripts/measureQuietSpeech.test.mjs','scripts/measureVoiceSpeed.test.mjs','scripts/measureKeyterms.test.mjs','scripts/measureTtsFirstAudio.test.mjs','services/shared/audioDecode.test.ts','services/shared/liveScoringAudio.test.ts','services/shared/audioDecoderSlots.test.ts','services/shared/paidAdmission.test.ts','scripts/verifyRelease.test.mjs','scripts/verifyCurrentHostedSchema.test.mjs','scripts/betaMetrics.test.mjs','scripts/replayDeletionJournal.test.mjs','deployment/containerAcceptance.test.mjs','deployment/observability.test.mjs','deployment/observabilityAcceptance.test.mjs','scripts/verifyVoiceAcceptance.test.mjs','deployment/validateEnvironment.test.mjs','deployment/validatePaidBudget.test.mjs','scripts/audioDecoderImage.test.mjs','deployment/deletion-journal/worker.test.ts','scripts/paidQuotes.test.mjs','scripts/shots/capture.test.mjs','scripts/push-check-guard.test.mjs','scripts/measureFluxEot.test.mjs','scripts/daily-tutor-plan.test.mjs','scripts/ttsV4TurboCheck.test.mjs','scripts/unslop-scan.test.mjs','scripts/repoStructure.test.mjs','scripts/measureHalfCascade.test.mjs','scripts/gateChecks.test.mjs','scripts/dev/canvasFree.test.mjs'];
if(!fast) {
  const result=run(process.execPath,['--test',`--test-reporter=${path.join(ROOT, 'scripts/gateReporter.mjs')}`,...releaseProofTests]);
  const tested = suiteSummary(result.out).tests ?? 0;
  const problems = suiteProblems('release/provider proofs', result);
  if (tested === 0 && problems.length === 0) problems.push(`release/provider proofs: no test ran.\n${result.out.slice(-4000)}`);
  for (const problem of problems) fail('release/provider proofs', problem);
  // Blessing is what records a missing floor, so only a recorded floor is enforced there.
  if (problems.length === 0 && !(bless && floors[PROOF_FLOOR_KEY] === undefined)) {
    for (const problem of belowFloor(PROOF_FLOOR_KEY, tested, floors[PROOF_FLOOR_KEY])) fail('tests', problem);
  }
  if (problems.length === 0) {
    releaseProviderProofTests = tested;
    for (const title of passingTestTitles(result.out)) passed.add(title);
  }
}

// ------------------------------------------------------------------ 3. hygiene

function testFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'graphify-out' || entry === '.loop') continue;
    const full = path.join(dir, entry);
    // lstat, not stat: .claude/worktrees links to the other checkouts, which are not this
    // tree's tests and whose device builds delete files mid-walk (the gate crashed on one).
    if (lstatSync(full).isDirectory()) testFiles(full, out);
    else if (isTestFile(entry)) out.push(full);
  }
  return out;
}

const onDisk = testFiles(ROOT).map((file) => path.relative(ROOT, file).split(path.sep).join('/'));
for (const rel of onDisk) {
  for (const problem of focusProblems(rel, readFileSync(path.join(ROOT, rel), 'utf8'))) fail('hygiene', problem);
}

// Every tracked test file must be matched by a floored workspace's test glob or be in the
// release/provider proof list, or it never runs.
const workspaceDirs = {};
for (const parent of ['packages', 'apps', 'services']) {
  for (const entry of readdirSync(path.join(ROOT, parent))) {
    let manifest;
    try { manifest = JSON.parse(readFileSync(path.join(ROOT, parent, entry, 'package.json'), 'utf8')); } catch { continue; }
    workspaceDirs[manifest.name] = { dir: `${parent}/${entry}`, script: manifest.scripts?.test ?? '' };
  }
}
const floored = Object.keys(floors)
  .filter((name) => workspaceDirs[name])
  .map((name) => ({ dir: workspaceDirs[name].dir, glob: workspaceDirs[name].script.match(/"([^"]*\.test\.[^"]*)"/)?.[1] ?? '' }))
  .filter(({ glob }) => glob);
for (const rel of unrunTestFiles(trackedTestFiles(ROOT), floored, releaseProofTests)) {
  fail('hygiene', `${rel}: no floored workspace's test glob matches it and it is not in the gate's release/provider proof list, so it never runs`);
}

// ------------------------------------------------------------------ 4. secrets

// A file-reading check, so it runs in fast mode too. Everything else the gate catches can
// be fixed by another commit; a credential that reaches history cannot be taken back, only
// rotated. The scanner walks what `git ls-files` carries — which is exactly what a push
// would publish — and reports a path and a line, never the matched value, so this failure
// is safe to print in a terminal and in CI logs.
//
// It runs in a child process with an explicit --experimental-strip-types rather than being
// imported, because gate.mjs is plain JavaScript and must keep working on the Node 22 floor
// this repo declares, where type stripping is not yet on by default.

{
  const scan = run(process.execPath, ['--experimental-strip-types', SECRET_SCANNER]);
  if (scan.code !== 0) {
    fail('secrets', scan.out.trim() || `${path.relative(ROOT, SECRET_SCANNER)} refused this tree and said nothing`);
  }
}

// ------------------------------------------------------------------- 5. agents

// Which model runs which agent is the whole design of /forge and /bug-sweep, and it lives
// entirely in one line of frontmatter. That line fails quietly: delete `model: fable` and
// the agent inherits the session model, the thinking silently moves, and every run still
// looks exactly the same from the outside. Nothing else in this repo would ever notice.

/**
 * Agent name -> the model it must stay pinned to. Fable (claude-fable-5-2) thinks and judges at
 * medium effort, except the plan auditor `design-architect` at high (founder, 2026-12-06); Opus
 * builds; the Sonnet diff reviewer `push-reviewer` runs at high.
 *
 * The four loop roles came first. The subsystem and product specialists below own a
 * territory the way a senior lead owns a subsystem, and /forge routes a contract to
 * whichever one owns the files or decision it touches. Fable is reserved for agents whose
 * whole output is a judgement or map rather than code.
 */
const AGENT_MODELS = {
  // the loop
  'design-architect': 'claude-fable-5-2',
  'work-judge': 'claude-fable-5-2',
  'bug-hunter': 'opus',
  'fix-verifier': 'opus',
  // the team, builders
  'frontend-engineer': 'opus',
  'backend-engineer': 'opus',
  'data-engineer': 'opus',
  'auth-engineer': 'opus',
  'api-engineer': 'opus',
  'revenue-engineer': 'opus',
  'performance-engineer': 'opus',
  'security-engineer': 'opus',
  'product-orchestrator': 'opus',
  'data-sync-engineer': 'opus',
  'voice-platform-engineer': 'opus',
  'tutor-behaviour-engineer': 'opus',
  'learning-science-engineer': 'opus',
  'onboarding-ux-engineer': 'opus',
  'practice-ux-engineer': 'opus',
  'progress-retention-engineer': 'opus',
  'design-system-engineer': 'opus',
  'privacy-safety-engineer': 'opus',
  'observability-engineer': 'opus',
  'deploy-engineer': 'opus',
  // generic builders for approved plans (StartUps/CLAUDE.md routing, 2026-10-19)
  'implementer': 'claude-sonnet-5-5',
  'implementer-opus-low': 'opus',
  'implementer-opus-medium': 'opus',
  // the push check's read-only reviewers (founder rule, 2026-10-31)
  'push-reviewer': 'claude-sonnet-5-5',
  'unslop-reviewer': 'opus',
  // the team, read-only
  'release-engineer': 'opus',
  'scaling-engineer': 'claude-fable-5-2',
  'repository-archaeologist': 'claude-fable-5-2',
  'social-systems-engineer': 'claude-fable-5-2',
  'qa-release-engineer': 'opus',
  'backend-architect': 'claude-fable-5-2',
  'database-security-architect': 'claude-fable-5-2',
  'voice-reliability-architect': 'claude-fable-5-2',
  'deployment-architect': 'claude-fable-5-2',
};

/**
 * Agent name -> the effort it must declare. Fable agents run at medium (founder decision,
 * 2026-11-15), except the plan auditor `design-architect` at high (founder, 2026-12-06); the
 * Sonnet diff reviewer runs at high and the cheap generic builder at low; a missing `effort:`
 * line means the session's effort, which is the same silent drift the model pin guards.
 */
const AGENT_EFFORTS = {
  ...Object.fromEntries(
    Object.entries(AGENT_MODELS)
      .filter(([, model]) => model === 'claude-fable-5-2')
      .map(([agent]) => [agent, 'medium']),
  ),
  'design-architect': 'high',
  'push-reviewer': 'high',
  'implementer-opus-medium': 'medium',
  'implementer-opus-low': 'low',
  'unslop-reviewer': 'high',
};

const readOrNull = (file) => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};

/** The frontmatter block only. A `model:` line in the prose body is not a pin. */
function frontmatter(source) {
  const block = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return block ? block[1] : null;
}

for (const [agent, expected] of Object.entries(AGENT_MODELS)) {
  const source = readOrNull(path.join(ROOT, '.claude', 'agents', `${agent}.md`));
  if (source === null) {
    fail('agents', `.claude/agents/${agent}.md is missing — ${agent} cannot be dispatched`);
    continue;
  }
  const head = frontmatter(source);
  if (head === null) {
    fail('agents', `${agent}: no frontmatter block, so nothing about it is configured`);
    continue;
  }
  const pinned = head.match(/^model:\s*(\S+)\s*$/m);
  if (!pinned) {
    fail('agents', `${agent}: no model pin — it would silently inherit the session model`);
  } else if (pinned[1] !== expected) {
    fail('agents', `${agent}: pinned to ${pinned[1]}, expected ${expected}`);
  }
  const wantEffort = AGENT_EFFORTS[agent];
  if (wantEffort) {
    const effort = head.match(/^effort:\s*(\S+)\s*$/m);
    if (!effort) {
      fail('agents', `${agent}: no effort pin — it would run at the session effort, expected ${wantEffort}`);
    } else if (effort[1] !== wantEffort) {
      fail('agents', `${agent}: effort is ${effort[1]}, expected ${wantEffort}`);
    }
  }
}

// A pin only defends an agent the map knows about. Without this, adding a new agent and
// forgetting to list it above produces exactly the silence this check exists to prevent:
// the file is there, it dispatches, and it runs on whatever model the session happened to
// be using. So the directory is the source of truth for *which* agents must be pinned, and
// the map is the source of truth for *what* they are pinned to.
let agentFiles = [];
try {
  agentFiles = readdirSync(path.join(ROOT, '.claude', 'agents'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.slice(0, -3));
} catch {
  fail('agents', '.claude/agents/ is missing — no agent can be dispatched');
}
for (const agent of agentFiles) {
  if (!(agent in AGENT_MODELS)) {
    fail('agents', `${agent}: on disk but not pinned in gate.mjs — it would inherit the session model unnoticed`);
  }
}

for (const command of REQUIRED_COMMANDS) {
  if (readOrNull(path.join(ROOT, '.claude', 'commands', `${command}.md`)) === null) {
    fail('agents', `.claude/commands/${command}.md is missing — /${command} does not exist`);
  }
}

for (const problem of guardWiringProblems(readOrNull(path.join(ROOT, '.claude', 'settings.json')))) fail('agents', problem);

// --------------------------------------------------------------------- 6. goal

const ledger = readFileSync(LEDGER_PATH, 'utf8');
/** @type {{id: string, title: string, severity: string, done: boolean, verifiedBy: string[]}[]} */
const entries = [];
let current = null;

for (const raw of ledger.split('\n')) {
  const heading = raw.match(/^###\s+(\S+)\s+[-—]+\s+(.+)$/);
  if (heading) {
    if (current) entries.push(current);
    current = { id: heading[1], title: heading[2].trim(), severity: '', done: false, verifiedBy: [] };
    continue;
  }
  if (!current) continue;
  const severity = raw.match(/^-\s*severity:\s*(P\d)/);
  if (severity) current.severity = severity[1];
  const status = raw.match(/^-\s*status:\s*\[( |x)\]/);
  if (status) current.done = status[1] === 'x';
  const verified = raw.match(VERIFIED_BY);
  if (verified) current.verifiedBy.push(verified[1]);
}
if (current) entries.push(current);

for (const { line, text } of malformedVerifiedBy(ledger)) {
  fail('goal', `docs/KNOWN_ISSUES.md:${line}: a verified-by line with text after the title is never checked — move the text to a note line\n  ${text}`);
}
if (entries.length === 0) fail('goal', 'docs/KNOWN_ISSUES.md has no entries — the goal file cannot be empty');

for (const entry of entries) {
  if (!/^P\d$/.test(entry.severity)) fail('goal', `${entry.id}: no severity`);
  if (entry.verifiedBy.length === 0) fail('goal', `${entry.id}: no verified-by test named`);

  if (!entry.done) {
    // Open work is the expected state while /forge builds against its own entries, so the
    // pre-commit hook must not refuse it. The full gate still does.
    if (!fast && (entry.severity === 'P0' || entry.severity === 'P1')) {
      fail('goal', `${entry.id} (${entry.severity}) is still open: ${entry.title}`);
    }
    continue;
  }
  // Ticked. Every test it names must have actually run and actually passed. In fast mode
  // nothing ran, so there is no honest way to check this — the full gate does it at push.
  if (fast) continue;
  for (const title of entry.verifiedBy) {
    if (!passed.has(title)) {
      fail('goal', `${entry.id} is ticked but no passing test is named "${title}" — tick follows the test, not the other way round`);
    }
  }
}

// -------------------------------------------------------------------- report

const ok = failures.length === 0;

if (bless && fast) {
  // Floors are raised from observed counts, and in fast mode nothing was counted.
  console.error('refusing to bless floors in --fast mode: no suite ran, so there is nothing to raise them to');
  process.exit(1);
}

if (bless) {
  // Blessing raises the floors, so it only needs the suites to be sound — an open
  // ledger item is work still to do, not a reason to leave new tests undefended.
  const blocking = failures.filter((f) => f.check !== 'goal');
  if (blocking.length > 0) {
    console.error('refusing to bless floors while typecheck, tests, hygiene or agents are red:');
    for (const f of blocking) console.error(`  [${f.check}] ${f.detail}`);
    process.exit(1);
  }
  const next = { ...floors };
  for (const [pkg, c] of Object.entries(counts)) next[pkg] = Math.max(floors[pkg] ?? 0, c.tests);
  next[PROOF_FLOOR_KEY] = Math.max(floors[PROOF_FLOOR_KEY] ?? 0, releaseProviderProofTests);
  writeFileSync(FLOORS_PATH, `${JSON.stringify(next, null, 2)}\n`);
  console.log('floors raised to', next);
  process.exit(0);
}

if (asJson) {
  console.log(JSON.stringify({ ok, failures, counts, databaseProofs, releaseProviderProofTests, open: entries.filter((e) => !e.done).map((e) => ({ id: e.id, severity: e.severity, title: e.title })) }, null, 2));
} else {
  const total = Object.values(counts).reduce((n, c) => n + c.tests, 0);
  for (const [pkg, c] of Object.entries(counts)) {
    console.log(`  ${c.fail === 0 ? '✔' : '✖'} ${pkg}: ${c.tests} tests, ${c.fail} failing (floor ${floors[pkg]})`);
  }
  if (fast) {
    console.log('  fast: hygiene, secrets, agents and the ledger only. No suite ran and no tick was verified.');
  } else {
    console.log(`  total: ${total} tests`);
    if(releaseProviderProofTests) console.log(`  ✔ shared release/provider proofs: ${releaseProviderProofTests} tests, 0 failing (floor ${floors[PROOF_FLOOR_KEY]})`);
    for (const proof of databaseProofs) console.log(`  ✔ ${proof.script}: all ${proof.migrationCount} migrations replayed`);
  }
  if (ok) {
    console.log(fast ? '\ngate: fast checks green' : '\ngate: green');
  } else {
    console.log(`\ngate: ${failures.length} failing check${failures.length === 1 ? '' : 's'}\n`);
    for (const f of failures) console.log(`  [${f.check}] ${f.detail}\n`);
  }
}

process.exit(ok ? 0 : 1);
