# /forge

`/bug-sweep` is for work that is already understood: the ledger says what is wrong, and the
job is to fix it. `/forge` is the high-risk route (founder, 2026-12-06): work where a wrong
plan is expensive.

```
/forge let a learner replay the last scene without losing their rung
```

Opus 5.5, the lead, plans it; Fable 5.2 audits the plan once; the founder approves; Opus
builds and tests it; Sonnet 5.5 reviews the diff once. Tests and `npm run gate` decide pass
or fail, not a judge.

## Why two models

The two halves of a change want different things. Deciding the shape rewards taking a long
look at the problem and rejecting four versions before writing anything down. Building the
shape rewards holding a lot of files in your head at once and not drifting.

So they are split. Opus writes the plan and builds it. `design-architect`, the plan
auditor, is pinned to `claude-fable-5-2` at high effort and `push-reviewer`, the diff
reviewer, to `claude-sonnet-5-5` at high effort; neither has `Edit` or `Write`. Opus delegates
a build step only when parts are parallel or would overflow its context, to the owning
specialist, or `implementer-opus-medium` when no specialist owns the files. `work-judge` is
retired from the route and runs only when the founder asks.

The risk tiers (founder, 2026-12-06; `StartUps/CLAUDE.md` holds the same table):

| Tier | When | Route |
|---|---|---|
| Low | copy, colours, spacing, a small fix, a rename | Opus alone, targeted tests, gate |
| Standard | one feature, endpoint or logic change | Opus plans briefly, builds, tests; one Sonnet review at push |
| High | frontend + backend + database together; auth, billing, money, security; database, migrations or RLS; a significant API contract; infrastructure or CI; voice pipeline timing; repo-wide passes; 3 or more packages or services | `/forge`: Opus plans, one Fable audit at high, Opus builds and tests, one Sonnet review, at most 2 fix cycles, at most 1 extra Fable audit for critical leftover risk |

Ceilings: low and standard work 0 Fable and at most 1 Sonnet; high risk 1 Fable before,
1 Sonnet after, at most 1 extra Fable, at most 2 review-and-fix cycles, then report what
remains.

This is a subagent split rather than a setting because it has to be. Claude Code's only
mode-dependent model setting is `opusplan`, which means Opus while planning and Sonnet
otherwise — there is no equivalent for Fable. A pinned subagent works regardless of what your
session is running on, which also means it keeps working when you switch models.

## The plan

Step 2 writes `.forge/<slug>/plan.md`: the files to touch, the risks, the tests, the
acceptance criteria and the ledger entries. Everything after that is measured against it.

**Ledger entries** are written before anything is built, which is the same rule LOOP.md sets
for the bug loop: an item you cannot phrase as "this test will prove it" is an item you do not
understand well enough to hand to a loop. They go into `docs/KNOWN_ISSUES.md` under an `F`
prefix, so forge work stays legible next to the `A`/`B`/`C`/`D` bug history.

## Why the reviews are capped

"Revise until it is great" has no stop condition. Ask anything whether work could be better
and the answer is always yes. So the route has ceilings: one Fable audit before the build,
one Sonnet review after, at most two review-and-fix cycles, and at most one extra Fable
audit, only for critical leftover risk. Each confirmed finding gets a failing test first,
then the fix. What remains after two cycles is reported, and anything worth doing outside
the plan is filed as a **P2**, which does not block the gate.

## The gate watches the wiring too

The whole design lives in one line of frontmatter per agent, and that line fails quietly:
delete `model: claude-fable-5-2` and the agent inherits the session model, the thinking
silently moves, and every run still looks exactly the same from outside.

So `scripts/gate.mjs` has a fourth check, `agents`. Every agent file must be pinned in its
`AGENT_MODELS` map: the nine Fable agents (`design-architect`, `work-judge`,
`scaling-engineer`, `repository-archaeologist`, `social-systems-engineer` and the four
backend architects) to `claude-fable-5-2`, the builders and loop roles to `opus`, and
`implementer` and `push-reviewer` to `claude-sonnet-5-5`. An `AGENT_EFFORTS` map pins
`effort: medium` on the Fable agents and `implementer-opus-medium`, `effort: high` on
`design-architect` (founder, 2026-12-06), `push-reviewer` and `unslop-reviewer`, and
`effort: low` on `implementer-opus-low`. It also fails if a command file has gone missing. It is the cheapest check in the gate and it
defends the only part of this that nothing else would notice.

## The local runner and forge

`npm run loop -- --plan docs/changes/<name>.md` now runs explicit tasks locally
in dependency order, with runner-owned checks, deadlines and resume checkpoints.
See [LOOP.md](LOOP.md) for the executable plan format. It works without a server.

The runner exposes read/edit tools and bounded check commands; it does not expose
Agent or Task delegation or invoke `/forge`. The Fable audit and Sonnet review and
their pinned roles remain this separate interactive workflow. A local task plan is
not a claim that those reviewers ran. Wiring unattended forge would need its own
contract, model availability checks and independent review evidence.

## Who actually builds it

Opus builds. When step 6 of `/forge` delegates a part, it does not hand it to a generic
executor: it reads the plan's files to touch and routes to whichever engineer owns those
paths, each of which knows the things about its territory that a generalist gets wrong.

The roster, the territories, and the two agents that answer rather than build are in
[TEAM.md](TEAM.md). One explanation per idea: this file stays about the route.
