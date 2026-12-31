## Start here

Apply the [fresh-session rule](AGENTS.md#fresh-sessions-for-all-development-agents)
to the lead and every worker. Never request compaction. Use the
[handoff guide](docs/changes/sessions.md) before the earlier host or 400K limit.

[AGENTS.md](AGENTS.md) is the repository map and common rules, [CONTEXT.md](CONTEXT.md)
routes to the domain docs, [DECISIONS.md](DECISIONS.md) records lasting choices, and
[docs/changes/](docs/changes/README.md) holds task contracts for substantial changes.
`MERCURY.md` imports this file and adds Mercury's own model routing.

The project lives at `~/Developer/Luvani-Main` (off iCloud since
2026-10-20). Work in the checkout attached to the task; a worktree is a valid root, and its
work is not landed until it goes through "Landing" below. Never move edits into another
session's checkout.

## Docs

Read [docs/README.md](docs/README.md), then the one file that answers the question.

| Question | File |
|---|---|
| Workspaces and who owns which decision | `docs/ARCHITECTURE.md` |
| A live session end to end | `docs/LIVE_VOICE.md` |
| The ladder, the rescue, what counts as right | `docs/PEDAGOGY.md` |
| Where learner data lives | `docs/STATE_AND_STORAGE.md` |
| Running and writing tests, worktree installs | `docs/TESTING.md` |
| The gate, the bug loop | `docs/LOOP.md` |
| The high-risk route and which model does what | `docs/FORGE.md` |
| Who owns which code, which agent to call | `docs/TEAM.md` |
| What is known to be broken | `docs/KNOWN_ISSUES.md` |

## The gate

Before finishing any change, run `npm run gate`: typecheck, every suite, the test-count
floors, every agent's model and effort pin, and no open P0 or P1 whose ticked box lacks a
passing test. `pre-commit` runs `gate:fast` and `pre-push` runs the full gate (`.githooks/`,
set by `npm install`). Fast mode ignores open P0/P1 because `/forge` files ledger entries
before it builds.

In a worktree, run `npm ci` and test from that checkout's root; a worktree without its own
`node_modules` binds to the wrong copies (`docs/TESTING.md`). Read the test count, not only
the failures. An unchanged main checkout's green tests never prove a worktree change.

## How to build

- Question the design first: what problem is this solving, and is there a smaller shape?
- Prefer an existing seam over a new mechanism (the `auth/` adapter, `llm/routing.ts`, a
  protocol tag, a versioned store). Name tradeoffs and risks before building.
- The model observes, code decides: judgement in prompts, policy in code.
- User-facing copy is design: warm, plain, short sentences, no em dashes, no scolding, honest.
- UI work follows `.claude/skills/unslop/` at build time (its audit, nine passes and checklist); `DESIGN.md` and `PRODUCT.md` win every clash.
- Nothing ships without a test that fails if the behaviour regresses, and `npm run gate` green.

**Minimal, surgical, test-first** (founder, 2026-11-01):
- **Assumptions first.** List them before writing code. If something is unclear, ask the founder.
- **The smallest code that works.** Nothing speculative.
- **Surgical changes.** Touch only the lines the ask needs: no drive-by refactors, renames or reformatting.
- **Test first.** Every confirmed review finding and every bug gets a failing test, then the fix. A doc or copy-only fix needs no failing test; copy a test already pins still updates that test.

Which model does what, the risk tiers and the call ceilings are in `docs/FORGE.md`.

## The team

`docs/TEAM.md` holds the roster. Two rules: **an engineer edits only its own territory**
and files work outside it; **`packages/core` pedagogy has no specialist on purpose**
(`learning-science-engineer` protects the one ladder, `docs/ARCHITECTURE.md` gives each part
one owner).

| Want | Run |
|---|---|
| High-risk work built and checked | `/forge <what>` |
| Is it safe to release | `/ship` |
| A backend architecture review | `/backend-review <scope>` |
| Check and stamp the version about to be pushed | `/push-check` (`--main` before landing) |
| Does this belong on main | `/land` |
| One pass at the ledger's top open item | `/bug-sweep` (founder's OK first) |
| A specific specialist | ask for it by name |

## graphify

`graphify-out/` is the code graph; the graphify hook prints the routing table on searches.
Seed on symbol names, never a sentence; prefer `affected` and `explain`; pass `--context call`
to `query`; `path` needs `--undirected`. After modifying code, run `graphify update .`
(community names are placeholders until `graphify label . --backend claude-cli`, then
`graphify export wiki`, runs from a signed-in `claude` CLI). Run `update` first, then `label`
with the `claude-cli` backend (plain `claude` silently falls back to filename labels), then
`export wiki`. On a truncated result narrow the query; never just raise `--budget`.

## TypeSafe Jev

Jev answers typed judgments (yes or no, one option, a score) and writes no text. When an LLM
call's whole answer is a judgment, load `/typesafe:typesafe-ai` and read its live docs before
designing, and say so in the plan. Writing stays on the brain.
- Today `packages/brain/src/llm/jevJudge.ts` screens the own-words judge; `brainClientFromEnv` wraps the brain in `JevFirstBrainClient` when `TYPESAFE_API_KEY` is set.
- Jev may only remove a brain call, never change what the brain is asked. Anything uncertain goes to the brain. Do not lower `JEV_PASS` without an eval on real French attempts.
- `[luvani:judge] answered by <model>` in the token server log shows what Jev settled.
- Learner text sent to Jev makes TypeSafe a recipient: `apps/mobile/src/legal/policy.ts` must name it before production.
- Dev tool: `npm run -s jev` (copy, doc drift, report checks) is advisory, costs a fraction of a cent, and never replaces the diff review or the gate; a low or uncertain answer means look closer, not fail. The session may run it without asking; a builder only when its brief says so. Send only repo code, docs, diffs, plans and agent reports, never `.env` contents, keys, learner or account data, Supabase rows or production logs.

## Landing

Decide it out loud when work reaches a stopping point: **LAND**, **HOLD**, **SPLIT** or
**ASK** (`.claude/commands/land.md`). Landing on a clear LAND is authorised standing work;
so is holding. HOLD beats a marginal LAND; SPLIT fits a session that drifted into a second topic.
Saying nothing is the only wrong answer.

- **Code reaches main by pull request** (founder, 2026-11-15): app, services, database, scripts and workflow tooling. `/land` pushes, opens the PR with the push-check results and the founder's OK, waits for `gate` and `source-contract`, and merges with a merge commit. `gh` is installed with Homebrew; the founder signs in with `gh auth login` in their own terminal. Docs-only records (decisions, ledger notes, logs) may go straight to main after `/push-check --main`. Main deploys to staging and the iOS preview channel.
- **Push check before every push** (founder, 2026-10-31, tiered 2026-12-06). `/push-check` runs, by tier:
  - every push: the gate, and the browser pass (Playwright at 375 and 320, light and dark) or a backend smoke;
  - standard and high: one Sonnet `push-reviewer` on the diff;
  - frontend (`apps/mobile/`, `packages/core/`): one design review, `unslop-reviewer` covering both the unslop and the Impeccable checklists; slop is fixed in the push, redesign ideas are queued for a board and never applied, and `DESIGN.md` and `PRODUCT.md` win every clash;
  - high risk and every push to main: `/security-review`; a high or medium finding blocks until fixed or the founder accepts it.
  - every confirmed finding is fixed (failing test first), then re-checked. A low tier skips the Sonnet review only when every changed path is in `apps/mobile/`, `packages/core/`, `docs/` or a root `*.md`.
- **The push guard** (`scripts/push-check-guard.mjs`, a `PreToolUse` hook) refuses `git push` and `gh pr merge` without a passing stamp for that exact commit, a push to main without a passing security review, a frontend push without a passing design review, and a direct push to main beyond docs. The founder can still push from their own terminal.
- **Never stage what this session did not write.** No `git add -A` or `git add .`; stage explicit paths. Unsure whose a file is: ASK.
- **Never merge while another session is mid-edit.** `git status` showing files you did not touch, or `git worktree list` showing a live worktree, means someone is working. Your own files may still land; theirs never do.
- **Push work branches as backups** (founder, 2026-10-20), from a checkout whose gate is green. Old reference branches go to `archive/<name>-<date>`.
- **Never `--force`, `--no-verify`, or rebase anything already pushed.**
