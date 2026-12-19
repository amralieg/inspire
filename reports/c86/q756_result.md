# q756 result (REQ-756)

REQ-756 NOT-WALKABLE scratch/c98_q756 9510676c2 The row is an ANSWER-DUE to Amr (a comparison), not a code defect: no root cause, no fix site, no fail-first test applies. origin/dev has no earlier attempt (git log --grep REQ-756: none) and no measured comparison anywhere in the repo.

## What dev has (REQ-582 decision, shipped)
The App labels each table (role, scope) with a compact fast model before a Let Inspire Decides run, writes the labels to <inspire_db>.__inspire_table_labels, and the agent reads them (runtime.app_table_labels = true, inspire_lib.py:112, reader at :72839). The agent's LLM classifier is only the fallback.

## Comparison (reasoned, NOT measured; every number below is unknown, no bench run was done)
| Axis | App-side fast classifier (REQ-582) | More tables stuffed into one agent context |
|---|---|---|
| Time to first use case | Classification runs in the App, parallel and per table, off the agent job; the agent starts with business tables already chosen | The agent must read every table's metadata before it can propose anything; grows with table count |
| Cost | One small-model call per table (or per small batch), linear and cheap | One large-model call whose input grows with tables; context caps (200k on Sonnet/Opus) force splitting at the scale in the ask (20 x 10 x 50 = 10,000 tables) |
| Use case recall | Risk: a wrong label drops a table before the agent sees it (needs gating against Sonnet labels, as REQ-582 proposed) | Risk: recall falls as context fills (lost in the middle); tables past the cap are never seen |
| Scale limit | None at 10,000 tables | Hard cap far below 10,000 tables |

Conclusion: keep the App-side classifier (it is the only option that fits 10,000 tables), and use the larger context only inside a selected domain, after the labels have cut the table set. The numbers (seconds to first use case, dollars, recall % on one bench dataset) are unknown until a bench6 run measures both arms; that run is not done here.

Not worked on: the measured bench run (needs a serverless run of both arms, over this task's budget and outside a code change), and REQ-582's open items (not on dev as a gated bench).

Created and deleted: no App, job, alert, dashboard or Genie space was created.

DONE c016664f5
