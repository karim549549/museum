# Software lifecycle

Spec first, then plan, tasks, code. Skills only advise; the checks below are what enforce it.

## Once
Run `/speckit-constitution` with: "Use AGENTS.md and docs/ as the principles. Tests before code for pure logic. No feature without a spec."

## For each prompt (02 to 08)
1. New branch: `feat/<number>-<name>`.
2. `/speckit-specify` with the prompt file.
3. `/speckit-clarify`, then **you** read the spec and approve it.
4. `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze`. Approve the plan.
5. `/speckit-implement`.
6. `npm run verify`, then check it in the browser yourself.
7. Open a pull request. A second agent session reviews it; you merge.

## Gates
| Gate | Runs | Blocks |
| --- | --- | --- |
| Stop hook | `npm run verify` when the agent finishes a turn | finishing with broken code |
| CI (GitHub Actions) | the same on every pull request | merging |
| Branch protection | on `main` | direct pushes |
| You | spec, plan and merge approvals | scope drift |

`verify` = type check, lint (with import boundaries), unit tests, build.

## Done means
Spec criteria met, checks green, screenshots for visual changes, spec updated if behaviour changed, nothing untested left unmentioned.
