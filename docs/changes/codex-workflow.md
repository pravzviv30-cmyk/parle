# Luvani workflow in Codex

- Status: workflow implemented, S7b pilot reviewed, draft verification in progress.
- Draft base: `main` at `90c10156`. S7b pilot base: redesign integration at `a7271b12`.
- Owner: Codex workflow worktree.

## Outcome and scope

Use the existing [landing contract](../../.claude/commands/land.md) and
[push-check contract](../../.claude/commands/push-check.md) from an explicit
Codex skill. The skill owns routing, handoffs and the founder approval points.
The pilot reviews S7b without edits. The paused look board is outside scope.

| Task | Owner | Allowed paths or actions | Acceptance |
|---|---|---|---|
| Version the opt-in workflow | Codex | Skill and agent definitions, narrow Git ignore rule, repo map and workflow decision | Explicit invocation only, model and effort visible, draft and merge authority recorded |
| Pilot the review handoff | Sol then Astra | Read S7b and its evidence at the recorded head | Concise findings, clearly identified evidence gaps and a landing disposition |
| Verify workflow files | Codex | Validate configuration, links and the existing gate in the change worktree | Record actual checks, prepare a draft when push requirements are met |

## Execution log

| Task | Result |
|---|---|
| Workflow | Implemented the [opt-in skill](../../.agents/skills/luvani-workflow/SKILL.md) and the [Sol worker](../../.codex/agents/luvani-sol.toml). |
| Configuration | Skill validator, TOML and YAML parsing, local links, and native Codex skill discovery passed. The debug command did not load the skill from a bare text mention. Select the skill in the picker for explicit invocation. |
| Integration-base gate | The workflow-only edits passed the full gate in the integration-based worktree with 8,621 workspace tests, 453 shared proofs and nine database replays. The draft targets main to keep the main-relative push check scoped to tooling. |
| Read-only S7b pilot | Sol Medium reviewed `c54feac8` against `a7271b12`. Astra High confirmed the findings and held S7b. The trial receipt can use the wrong selected offer, unavailable Restore can hide feedback, and the current-plan CTA can look actionable. No S7b gate or browser run was performed. |
