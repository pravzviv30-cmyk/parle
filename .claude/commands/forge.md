---
description: The high-risk route. Opus plans, one Fable 5.2 audit at high, the founder approves, Opus builds and tests, one Sonnet review, at most two fix cycles. Tests and the gate decide.
argument-hint: [what you want built]
---

Build `$ARGUMENTS` through the high-risk route (founder, 2026-12-06). Opus, the lead, plans
and builds; `design-architect` on Fable 5.2 at high audits the plan once before any edit;
`push-reviewer` on Sonnet at high reviews the diff once after. Tests and `npm run gate`
decide pass or fail, not a judge.

## When to use this route

High risk: frontend, backend and database together; auth, billing, money, security;
database, migrations or RLS; a significant API contract change; infrastructure or CI;
voice pipeline timing; repo-wide passes; 3 or more packages or services. Low and standard
work does not use it (`docs/FORGE.md` has the tiers).

Ceilings: 1 Fable audit before, 1 Sonnet review after, at most 2 review-and-fix cycles, at
most 1 extra Fable audit.

1. **Scope the work.** The files in play, the existing pattern this would follow, anything
   already broken nearby. Orient with graphify (`affected` and `explain` for named symbols,
   `query --context call` seeded on symbol names, never a prose question). Keep it short.

2. **Write the plan** to `.forge/<slug>/plan.md`, where `<slug>` is a few kebab-case words
   from the request: the files to touch, the risks, the tests, the acceptance criteria, and
   the ledger entries in the format `scripts/gate.mjs` parses (the Format section of `docs/KNOWN_ISSUES.md`), each
   with a `verified-by` test title. Continue the `F` numbering from the highest in
   `docs/KNOWN_ISSUES.md`.

3. **One Fable audit.** Dispatch `design-architect` (Fable 5.2, high, read-only) with the
   request, the plan path and pointers to the code, contracts and constraints it touches.
   Fold in the valid findings; note the ones you reject and why.

4. **Get approval before any edit.** Show the plan. In plan mode that means
   `ExitPlanMode`; otherwise ask plainly and wait. A stage with learner-facing copy or new
   states gets the design review on its plan before the build, folded into the one founder
   question round (founder rule, 2026-11-19).

5. **File the ledger entries** from the plan into `docs/KNOWN_ISSUES.md`, verbatim, before
   the work, so the gate is watching while you build.

6. **Build.** Opus builds. Delegate only when parts are parallel or would overflow your
   context, to whoever owns the files, with the plan and the ledger entries verbatim. Where
   no specialist owns the files, use **implementer-opus-medium**. Where an item is a
   **defect** rather than new work, dispatch **bug-hunter**.

   | Files to touch | Engineer |
   |---|---|
   | programme roadmap, evidence matrix, ownership, risks | **product-orchestrator** |
   | repository inventory, duplicates, stale claims, deletion candidates | **repository-archaeologist** |
   | `apps/mobile/src/` screens, tabs, components, theme, nav | **frontend-engineer** |
   | welcome, auth handoff, consent, first useful French | **onboarding-ux-engineer** |
   | review, drills, saved phrases, attempt/reveal | **practice-ux-engineer** |
   | progress, goals, reminders, return cues | **progress-retention-engineer** |
   | theme tokens, components, motion, contrast, visual QA | **design-system-engineer** |
   | `apps/mobile/src/auth/`, `token-server/src/auth.ts` | **auth-engineer** |
   | any `store.ts`, `storage/scope.ts`, profile migrations | **data-engineer** |
   | Supabase learner sync, RLS, offline queue, conflicts | **data-sync-engineer** |
   | `server.ts` endpoints, `core/src/protocol/`, `brain/src/llm/` | **api-engineer** |
   | `services/tutor-agent/`, the rest of `token-server/` | **backend-engineer** |
   | LiveKit grants, participants, STT/TTS, reconnect, hard duration | **voice-platform-engineer** |
   | tutor persona, rescues, recasts, mode parity, safety behaviour | **tutor-behaviour-engineer** |
   | mastery, retrieval, spacing, scaffold fading, evidence validity | **learning-science-engineer** |
   | `core/src/metering/`, entitlement writes, anything priced | **revenue-engineer** |
   | `ttsCache.ts`, `warmCache.ts`, `timing.ts`, cache breakpoints | **performance-engineer** |
   | rate limits, secrets, CORS, headers, `agentAuth.ts` | **security-engineer** |
   | consent, retention, deletion, analytics privacy, safety policy | **privacy-safety-engineer** |
   | friends, leaderboards, sharing, competition | **social-systems-engineer** |
   | `usage.ts` logging, `live/failure.ts`, diagnostics | **observability-engineer** |
   | `app.json`, `eas.json`, CI, containers | **deploy-engineer** |
   | independent final gate, device/build matrix, rollback | **qa-release-engineer** |

   Two rules. **Core pedagogy has one specialist, `learning-science-engineer`**: it protects
   the canonical implementation rather than creating a second ladder. And **an engineer
   edits only its own territory** — where the contract spans several, dispatch each in turn
   on its own files rather than letting one reach across. Work outside every territory is a
   new ledger entry, not a quiet extra edit.

   The backend architects are not dispatched by default: only through `/backend-review` or
   with the founder's OK.

   | Design decision | Architect |
   |---|---|
   | cross-service ownership, protocol and state transitions | **backend-architect** |
   | auth, RLS, grants, migrations, privacy, money storage | **database-security-architect** |
   | voice admission, media, typed commands, settlement and recovery | **voice-reliability-architect** |
   | hosting, CI enforcement, release compatibility and restore | **deployment-architect** |

7. **Test.** Targeted tests first, then `npm run gate`.

8. **One Sonnet review.** Dispatch `push-reviewer` (Sonnet, high, read-only) with the diff
   written to a file, the plan and the test results. It is the push-check review for that
   commit.

9. **Fix confirmed findings**, each with a failing test first, then rerun the affected
   tests and the gate. At most 2 review-and-fix cycles; then report what remains. One extra
   Fable audit only for critical leftover risk.

10. **Report.** **PASS**, **CONDITIONAL PASS** or **FAIL**: what was asked, what was built,
    the gate before and after, what remains. Tick each ledger box whose named test passed.
    Then one usage line: the models and efforts, why each agent ran, and the tests run.

Never weaken a test, lower a floor, or tick a box the gate cannot confirm.
