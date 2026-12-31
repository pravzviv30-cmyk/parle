# Fresh sessions and Orca agents

Use this for all Luvani development models, including leads, reviewers and
terminal workers. The in-app French tutor is outside this workflow.

## Start in Orca

Save the [Luvani command card](orca.md) for role briefs, terminal splits
and macOS reminders.

1. Open Luvani in Orca. Choose the workspace containing your task and open
   a new agent chat there. Use one coordinator as your point of contact.
   Codex is the current default on this Mac. Check available agents with
   `"$ORCA_CLI_COMMAND" agent installed --json` in an Orca terminal.
2. Give the lead an outcome and a check. For a first exercise paste the brief
   below. The lead uses Orca orchestration to open separate workers, collect
   reports and compare findings. You can stay in the lead chat.
3. Inspect the evidence before authorising edits. Give each writer specific
   files and one acceptance test. Keep shared interfaces and final integration
   with the lead. Give push approval separately.

### First exercise

> Read AGENTS.md and docs/changes/sessions.md. Coordinate two read-only Orca
> workers in separate terminals in this checkout. One traces how an all-unsure
> retake preserves the current plan in TempoPlacement and TempoCourse. The
> other reviews how TempoPlanViews explains the outcome to a returning learner.
> Each should report file and symbol, one reproducible case, expected versus
> observed behaviour and gaps in under 200 words. Distinguish source review
> from a running test. No edits, builds, paid calls or pushes. Apply the
> 400K fresh-session rule to every worker. Reconcile both reports and recommend
> the smallest next test.

### Choose the team

| Job | Setup |
|---|---|
| One small change | Work directly with the lead |
| Independent investigations | One lead with one or two workers sharing a read-only checkout |
| Parallel edits | Assign disjoint paths. Use separate Orca child worktrees if changes or generated files might collide. Verify the starting commit of each. |
| Dependent edits | Decide the contract first. Verify the producer before starting the consumer. |
| Integration | One writer checks diffs, runs focused tests and the full gate, and reports gaps |

Start with one worker when memory pressure rises. Check Activity Monitor's
Memory Pressure and swap trend before adding a second. Queue builds, npm
installs, simulators and full gates one at a time. Each new checkout needs its
own locked install for verification. More chat context and more Mac RAM are
different constraints.

Use a fast model for bounded searches and a stronger reasoning model for
ambiguous design, privacy or cross-service decisions. Request a particular
agent or model in the brief if it matters. Keep model choices within installed
capabilities and existing project rules.

## Context policy

Check at the start, before large reads or tool calls, before dispatch and at
each milestone. Use active context including instructions, tool results and
expected output. Lifetime billing totals are unsuitable. Keep logs in ignored
output files and read only relevant excerpts.

| Earliest boundary | Prepare at 80% | Transfer by 90% |
|---|---|---|
| 400,000 | 320,000 | 360,000 |
| 200,000 | 160,000 | 180,000 |
| 128,000 | 102,400 | 115,200 |

Use the smallest of 400,000, the model window and the host's automatic
compaction trigger. Never deliberately compact. If the next operation could
reach the transfer point, hand off first. At the boundary stop taking work.
If a host compacts unexpectedly, verify from disk and transfer immediately.
The helper uses supplied counts. It cannot see a provider's private meter,
disable automatic summarisation or intercept a long tool result.

Run from the checkout root. Arguments are used tokens, model window, compact
trigger and optional upcoming tokens. Use `off` only for confirmed disabled
compaction. Use `unknown` for unavailable readings. With incomplete readings,
treat the displayed thresholds as upper bounds. Keep tasks small, checkpoint
after each and transfer before expanding scope.

```sh
node scripts/session.mjs check 310000 1000000 500000 55000
node scripts/session.mjs prepare
```

The example projects 365,000 tokens and calls for an immediate handoff.
The second command prints a unique, ignored file in `output/handoffs/`.
Fill every field. Use “none” where appropriate. Record the original goal,
constraints and approvals, exact paths, existing unrelated edits, checks
and failures, active run IDs, ownership, risks and the next safe command.
Reference the [change plan](README.md) and evidence paths. Never copy chat
history, credentials, real learner data or raw logs. Keep the note short.

## Transfer ownership

1. The lead verifies worker outcomes and settles active writers before
   changing sessions. A worker at its threshold returns its note to the
   coordinator as unfinished work. The lead starts a fresh worker for the
   remaining scope. Old run mail may still belong to the old coordinator.
   Silence never proves a worker stopped.
2. Review the note and current diff. Replace the example path below with the
   actual path and choose an installed agent. Preview prints arguments only.
   Run start once when authorised to transfer. The helper uses Orca's configured
   chat or terminal surface in the same checkout. It passes only a short
   instruction and file path. No conversation is resumed.

```sh
node scripts/session.mjs preview output/handoffs/session-ABC123/handoff.md codex
node scripts/session.mjs start output/handoffs/session-ABC123/handoff.md codex
```

3. Verify the launch receipt and prompt delivery, record the handle and stop
   working in the old session. The marker prevents duplicate starts. If the
   result is uncertain, inspect the workspace and follow Orca's recovery
   instructions. Never launch a duplicate. If no launch occurred, open a
   fresh chat manually in the same workspace and paste the prompt below.
4. The recipient checks the real checkout, branch, HEAD, status, diff and
   active writers before accepting ownership. Resolve drift first. Rerun the
   smallest relevant check. Continue within the user's existing authority.
   Local notes do not travel with a Git branch. Keep durable decisions and
   cross-machine evidence in the reviewed project records.

> Read AGENTS.md and docs/changes/sessions.md, then read the handoff at
> [insert path]. Verify its claims against disk. Tell me the current goal,
> remaining risks and first check. Continue only the authorised task. Apply
> the same context rule to every agent. Do not push without approval.
