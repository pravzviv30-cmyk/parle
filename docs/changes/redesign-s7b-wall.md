# S7b plans wall verification

- Starting point: `c54feac8`, with redesign integration at `a7271b12`.
- Owner: Sol implements the approved scope. Astra reviews the final result and
  owns landing into redesign integration.
- Founder approval: 2026-12-21, including the bounded controller change for
  checkout selection and recorded offer terms.

## Scope and acceptance

| Task | Allowed scope | Proof |
|---|---|---|
| Prevent drift while checkout is active | Plans wall controller, both receipt consumers, and related tests | Tier and period controls are disabled while busy or holding. Repeated taps do not change the attempt. The confirmed trial reads the purchased offer and server end date, with no inferred offer after a restored or reopened checkout. |
| Keep status and controls usable | Mélange plans wall model/view, shared interaction parts, fixtures and tests | Unavailable plans render the existing Restore result. The current-plan action is disabled without a waiting announcement. An eligible different plan remains selectable. |
| Verify the stage | Existing mobile tests, gate, and preview and local test-learner routes | Exercise the agreed light and dark sizes, flag-off canary, and Settings, account and plans routes. Record the final head's reviews and hosted checks. |

The display reuses the existing purchase, restore, allowance and entitlement
rules. The receipt change uses the in-memory offer from the guarded attempt.
Keep the pinned store and recovery handler bodies, offer copy and prices.

## Execution log

| Date | Check and result |
|---|---|
| 2026-12-21 | Forked a fresh Codex worktree from the clean S7b checkpoint. The redesign integration ref and merge base both resolve to `a7271b12`. |
| 2026-12-21 | Read the required [Expo SDK 57 reference](https://docs.expo.dev/versions/v57.0.0/) and installed locked dependencies with `npm ci` in this worktree. |
| 2026-12-21 | Sol Medium added failing tests for the checkout lock, receipt binding, the unavailable Restore notice, and the disabled current-plan control. All four reproduced before the fix. |
| 2026-12-21 | The final focused run passed 270 tests, including the pinned money handlers, the shared controls, the wall recovery tests and the redesign route guard. Mobile typecheck and `git diff --check` passed. Defect proofs are recorded under F1518 and F1519. |
| 2026-12-21 | Astra reviewed the integrated stage against its target. A new failing test reproduced the no-offer refusal link from the S7b checkpoint. A second failing check caught the shared lead-card and sheet primary dropping the disabled state. The review fixes preserve the free-practice action and only show the plans link when a plans page exists. |
| 2026-12-21 | Both review regressions failed first, then the expanded wall, out-of-time, controls, route and purchase tests passed. Mobile TypeScript and whitespace checks passed. |
| 2026-12-21 | Discarded preliminary browser captures after confirming that the launch curtain could still cover the screen. A targeted DOM trace showed Restore in the unavailable state and all four held choices disabled. The rerun waits for the launch curtain to detach before reading controls or capturing evidence. |
| 2026-12-21 | Astra High cleared the code, design and defensive security review at `bd589658`. The main-relative design scan was clean against its baseline. |
| 2026-12-21 | Browser passed 192 of 192 preview cases at 375×812 and 320×640 in light and dark. Verified the unavailable Restore result, held choices, current-plan CTA and no-offer refusal. Screenshots and result JSON are in the local ignored push-check folder. |
| 2026-12-21 | The local disposable learner reached four Mélange routes and three Bright routes with no console errors in the final samples. Earlier runs found a wrong local origin and the disposable service's request limit. The final run used the documented localhost origin and a fresh local session. |
| 2026-12-21 | Verification used local and synthetic purchase fixtures. Native transaction acceptance stays with the existing release checks. |

The final full gate, push-check stamp and hosted results are recorded on the
stage's GitHub PR.
