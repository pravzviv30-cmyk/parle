---
description: Check the version you are about to push, scaled by risk tier. Every push gets the gate and a browser pass or backend smoke; standard and high add one Sonnet diff review; frontend adds one design review; high and --main add the security review. Fix what they find and stamp the commit so the push is allowed.
argument-hint: "--tier low|standard|high [--main] [optional: what the branch does]"
---

Run this **before every push**, of a branch or of `main` (founder rule, 2026-10-31, tiered
2026-12-06). It looks at the exact version being pushed and fixes what it finds before
anyone pulls it. A `PreToolUse` hook (`scripts/push-check-guard.mjs`) refuses `git push`
and `gh pr merge` from a Claude session until this command has stamped the commit.

`$ARGUMENTS`:
- `--tier low|standard|high` (required; when unsure, use `standard`). The tiers are in
  `docs/FORGE.md`.
- `--main` means the next push is a landing on `main` (`/land` runs it that way).
- Anything else is what the branch does, for the reviewers.

| Tier | Checks |
|---|---|
| every push | scope, gate, browser pass (frontend) or backend smoke |
| standard, high | plus one `push-reviewer` on the whole diff |
| frontend, any tier | plus one design review |
| high, or `--main` | plus `/security-review` |

Work in the checkout being pushed (a worktree with its own `npm ci`, or the main
checkout), never in another session's tree. Stage by explicit path; never `git add -A`,
`--force` or `--no-verify`.

## 1. Scope

```bash
git status --porcelain
git fetch origin --quiet
git diff --stat origin/main...HEAD
git diff --name-only origin/main...HEAD
```

The scope is always the whole branch against `origin/main`, not only what is new since
the last push, so the review sees every commit together. Shell state does not carry
between calls, so write `origin/main...HEAD` out each time rather than a variable.

The working tree must be clean apart from files this session wrote and is about to commit;
the check covers HEAD, so commit first. Sort the changed files:

- **Frontend:** `apps/mobile/**` and `packages/core/**` (the app imports it).
- **Backend:** `services/**`, `packages/brain/**`, `supabase/**`, `deployment/**`. A
  change in `packages/brain` that the app also imports counts as both.
- **Docs or tooling only:** neither suite of runtime checks applies; the gate and the
  review (by tier) still do.

## 2. Gate

```bash
npm run gate
```

Red is a stop: fix it first. Record the counts it prints.

## 3. Frontend: look at the version being pushed (Playwright)

Only when frontend files changed. Start this checkout's web build in the background, on a
free port, from the checkout root:

```bash
EXPO_PUBLIC_LUVANI_SCREEN_PREVIEW=1 npm run web --workspace=@luvani/mobile -- --port <port>
```

Use the screen-preview build for screens with `?preview=` keys (`dev/OnboardingPreview.tsx`),
and a second build without `EXPO_PUBLIC_LUVANI_SCREEN_PREVIEW` (add
`EXPO_PUBLIC_LUVANI_CANVAS_LEARNER=1` for a signed-in learner) for real flows.

With the **Playwright plugin** (`mcp__plugin_playwright_playwright__*`), for every screen
the diff touches and the screens that import a changed shared part:

1. `browser_resize` to 375x812, then 320x640; `browser_emulate_media` light, then dark.
2. `browser_navigate`, wait for the launch screen to leave, `browser_snapshot`.
3. Press each control the diff added or changed (`browser_click`), and go back.
4. Collect `browser_console_messages` (errors and warnings) and `browser_network_requests`
   (anything 4xx/5xx or failed).
5. `browser_take_screenshot` into `reviews/push-check/<YYYY-MM-DD>-<branch-slug>/`, which
   git ignores, so the check leaves the tree clean.

Report as a finding: a console error or React warning, a failed request, clipped or
overlapping text, a control that does nothing, a horizontal scroll or broken layout at
320, a state that never leaves loading, or dark mode showing light colours. `npm run shots`
is the quick way to get the 320/375 light/dark set as well.

Stop the servers when done.

## 4. Backend: boot and smoke

Only when backend files changed.

- Run the touched workspaces' suites (`npm test --workspace=<name>`), already in the gate,
  plus any `verify*` script that names the touched area.
- Boot each touched service locally in the background (`npm run dev --workspace=@luvani/token-server`,
  the `token-server-local` entry in `.claude/launch.json`), then hit `GET /health` and
  `GET /ready`, and each endpoint the diff touched with a valid and an invalid request.
  Read the logs for errors, unhandled rejections and secrets printed.
- Never call paid providers or production; local and fake providers only.

## 5. Diff review (standard and high)

Write the whole diff to the review folder (git ignores it):

```bash
mkdir -p reviews/push-check/<YYYY-MM-DD>-<branch-slug>
git diff origin/main...HEAD > reviews/push-check/<YYYY-MM-DD>-<branch-slug>/branch.diff
```

Dispatch ONE `push-reviewer` (Sonnet, high, read-only) with the checkout path, the diff
file path, what the branch is for, the requirements or plan (`.forge/<slug>/plan.md` or
`docs/changes/`), and the gate, browser and backend results so far. A `/forge` run's
Sonnet review is this review for that commit. `/code-review` is not run by default; it stays
available when the founder asks. Check every finding in the code yourself before acting.

## 6. Design review (frontend)

Only when frontend files changed (`apps/mobile/**`, `packages/core/**`), on any tier.

**Who.** ONE Agent `subagent_type: "unslop-reviewer"` with `model: "opus"`. It covers both
the unslop and Impeccable checklists. The Impeccable plugin's finish reviewer is no longer
dispatched.

**Prepare.** Run the scan, and find the newest Impeccable plugin version (a plain `ls`
puts 4.10.0 before 4.8.0):

```bash
node scripts/unslop-scan.mjs --diff origin/main...HEAD
ls ~/.claude/plugins/cache/impeccable/impeccable/ | sort -V | tail -1
```

**Optional detector**, run by the session against the section 3 web build, advisory and
web-only, never the native verdict:

```bash
~/.claude/plugins/cache/impeccable/impeccable/<version>/skills/impeccable/scripts/impeccable detect --json --viewport 375x812 <web build URL>
```

**Brief.** The diff file from section 5 (or `git diff origin/main...HEAD -- apps/mobile
packages/core` written to the same folder on a low tier), `DESIGN.md`, `PRODUCT.md`, the
section 3 screenshot paths with size and mode, the scan output, the detector output or
"none", the skill at `.claude/skills/unslop/SKILL.md`, the Impeccable reference folder
`~/.claude/plugins/cache/impeccable/impeccable/<version>/skills/impeccable/reference/`, and
what the branch does. **DESIGN.md and PRODUCT.md win every clash.**

**Result.** `pass` when every confirmed slop item on lines this diff added or changed is
fixed and the reviewer named the Impeccable reference file it read; `fail` otherwise. Slop
in older code nearby is written up as out of scope and never blocks. `n/a` only when no
frontend file changed; the guard refuses `--design n/a` on a frontend commit.

**Proposals** are never applied and never block. Before the stamp, add each as a row in
the "Proposals from push-check" table in `docs/DESIGN_PARTNERSHIP.md`, reviewer `design`,
State `queued for a board`, and commit by path; nothing is put to the founder (founder
rule, 2026-11-19). That commit only adds doc rows, so it does not reopen sections 3 to 6.
When the branch would conflict with other open PRs on that table, put the rows in the PR
body instead and land them in one docs-only commit on `main` after the merge.

## 7. Fix loop

For each confirmed finding: first a test that reproduces it and fails (founder rule,
2026-11-01; a doc or copy-only fix needs no failing test first; copy a test already pins
still updates that test), then the fix, commit by explicit path, and re-run the gate and the
check that found it. At most 2 review-and-fix cycles; then report what remains. A review
is not repeated without a new reason.

A finding left unfixed (out of scope, needs a decision) is written in the report and in the
branch's `docs/changes/` log, never dropped quietly. If one blocks correctness, the result
is `fail`.

## 8. Security review (high, and `--main`)

After section 7. Run the built-in **`/security-review`** (Skill `security-review`) on
`git diff origin/main...HEAD`. Any high or medium finding blocks until it is fixed or the
founder accepts it in chat; record the founder's words if so. For a backend or data change,
also consider `/backend-review`.

## 9. Stamp

Stamp the exact commit that will be pushed, after the last fix commit. For a landing, that
is the branch tip, which the guard checks again as the PR head at `gh pr merge` (see `/land`):

```bash
node scripts/push-check-guard.mjs stamp --tier <low|standard|high> --gate pass --playwright <pass|fail|n/a> --backend <pass|fail|n/a> --review <pass|n/a> --design <pass|fail|n/a> --security <pass|n/a> --notes "<counts, reviewers, findings fixed>"
```

- `n/a` is for checks that do not apply, never for one that was skipped.
- `--review n/a` only with `--tier low`, and only when every changed path is in
  `apps/mobile/`, `packages/core/`, `docs/` or a root `*.md`. A later commit holding only
  fixes from the review may be stamped `--review pass`, citing it in `--notes`.
- `--design n/a` is refused on a frontend commit.
- The stamp is per commit: a new commit needs a new check.

Push as its own Bash command. The guard refuses `git commit ... && git push` (or a
switch, merge or ref rewrite before the push) in one call, because it checks the commit
before the earlier command makes a new one.

## 10. Report

A few lines: the tier, the gate count, what the browser pass or smoke covered and found,
what the diff review found and fixed, the design verdict with slop fixed and proposals
queued (frontend), the security result (high or `--main`), and the stamp result. Then push
(with the keepalive `GIT_SSH_COMMAND="ssh -o ServerAliveInterval=20 -o ServerAliveCountMax=30"`)
and confirm with `git ls-remote`.
