---
name: luvani-workflow
description: Run Luvani's opt-in Astra and Sol design, implementation, review and PR workflow. Use only when the user explicitly invokes this workflow.
---

# Luvani workflow

Use a **GPT-6.3 Astra** parent session. Start at **Medium** for ordinary
routing and review. Use **High** for substantial UI/UX, ambiguous product
decisions, multi-workspace changes, or high-risk reviews such as auth, billing,
navigation and release tooling. Choose the lead's effort in the model picker.
If the session cannot provide the requested model or effort for the work, name
the limitation and keep any remaining work to the scope the user authorizes.

## Establish scope

Read [CONTEXT.md](../../../CONTEXT.md), then follow the relevant route and
applicable AGENTS.md. For redesign work, confirm the active integration ref and
current stage handoff before using a preview or editing. While the v1 freeze
applies, use the approved sequence and boards. Leave paused work paused.

Ask the founder once before committing to material design direction, navigation
or product behavior, or a decision involving pricing, privacy, production or
release. Group related questions. Continue read-only discovery and already
approved work while waiting. For an explicit read-only review, inspect the
assigned revision and existing evidence without editing, stamping, publishing
or changing checkouts.

## Route and review

1. Astra owns design, interaction and accessibility decisions and the final
   review. It may implement the design itself or delegate code whose outcome
   and boundaries can be stated precisely. Keep a trivial edit in one thread
   when a separate handoff costs more than the edit.
2. Delegate one bounded task at a time to `luvani_sol`. Request **Low** for
   mechanical work, focused evidence collection or simple tests, and **Medium**
   for implementation or a code-path review that needs deeper reasoning. If
   named agents are unavailable, explicitly request GPT-6.2 Sol and the chosen
   effort. If Sol uncovers an ambiguous decision or material risk, Astra takes
   it back. Keep at most one lead and one worker active, with one gate and one
   browser run at a time.
3. Send a compact brief with the checkout, base and head, goal, relevant
   context links, allowed files and actions, required checks, and stop
   conditions. Ask for a short result with paths, test outcomes, and evidence
   gaps. Where the runner supports it, send just the brief and needed context.
4. Review the worker result and relevant diff once against the requirements.
   For user-facing changes, inspect the running journey and relevant states
   using the approved design. Recheck revised areas after confirmed findings
   are fixed. After two review-and-fix cycles, report unresolved blockers to
   the founder. Record the actual models and efforts, checks, evidence and
   usage when available.

## Prepare a draft PR and land only with approval

Follow the repository's [landing contract](../../../.claude/commands/land.md)
and [push-check contract](../../../.claude/commands/push-check.md) as requirements
for evidence. Use the Codex equivalents for code, design and security review,
and report any required check the session cannot perform. Use the locked install
and full `npm run gate` in the change worktree. Before a push, record the actual
required results with the existing push-check guard for the committed SHA.
Review-only work ends with findings and disposition, without a stamp or PR.

When the requested work includes PR preparation and the checks pass, push via
the repo hooks and open a **draft PR** into the authorized base. Include the
checked SHA, check outcomes and any acceptance gaps. Attach the PR to the Codex
chat where supported.

Keep the PR in draft until the founder approves merging the specific PR and
reviewed head. Re-check that head, the target branch and the required checks
`gate` and `source-contract`. Use the guarded merge route in the landing contract. Pass
`--match-head-commit` with the approved SHA on both manual and auto-merge paths.
If auto-merge is armed, disarm it before pushing another head. A changed head
needs fresh verification and approval. Merge through the normal GitHub checks
without admin bypass. Astra's review, a green gate and founder approval all
need to be present.
