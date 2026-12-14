# check102: REQ-102 Measure-step method picker (origin/dev 17ea35f24)

| Row | Result | Evidence |
|---|---|---|
| R01 code presence | FAIL: picker is gone | No `data-money-method` and no "How does your business measure the value of each record?" in app/frontend/src or app/agent/agent/app_shell. Removed by 7d155e008 (2026-11-22, "REQ-472, REQ-473, REQ-474: value dialog steps ... drop method/movement/sign quest"), found with `git log -S'data-money-method'`. 3c086d086 changed wizardMoneySession.ui.test.mjs to assert zero `[data-money-method]` controls and no method decision on Measure. |
| R02 live walk | NOT RUN: nothing to walk | app/scripts/live_walk/measure102.mjs does not exist on origin/dev, and the four-option UI is absent. A walk would only prove the absence. |

Still present: MoneyRuleEditor.jsx (ImplementWizard.jsx:3019, `data-money-part` at :2996) with Currency decision only; METHOD_NAMES (moneyDefaults.js:15) and fixed/column/equation handling remain in the value wizard and shell_sql.py. "Vibe box" has no match as a measure option.

Verdict: REQ-102 "fixed / equation / data figure / vibe box chosen on the Measure step" is superseded by REQ-473. The LIVE-PASS in the ledger no longer holds for the current build. Whether the value wizard still offers these methods is not walked here (non-goal: no fixes). Suggest the ledger mark REQ-102 SUPERSEDED-BY REQ-473 or re-scope it to the value wizard.

Not done: my-adp walk, screenshots, viewport checks.
DONE 4699a17ce
