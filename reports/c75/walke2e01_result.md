# walke2e01: REQ-E2E-01 live walk on pinned build (dev c7841cd1b)
App: https://inspire-c80-walk634n-8259555029405006.gcp.databricksapps.com (my-gcp, state RUNNING, deployment 01f1f87113d519709332f7206be5e34d)
Acceptance (ledger line 1215): one live chain Discover -> value -> docs -> Build MVP -> run MVP -> App/dashboard/Genie/alert green. No earlier reports/c75 result names E2E-01 on origin.
Precondition (brief section 8): confirm no job of the App's service principal is running. At 2026-12-15 about 11:2xZ `jobs list-runs --active-only` on my-gcp showed 9 active runs owned by the App SP (readiness previews AI009UC001-004, AI010UC002, and 4 "go/inspire - MVP" builds). The App is in use by another walk; starting a Discover run now would contend with them and cannot give a clean E2E chain.
E2E-01 R01 1440x900 BLOCKED App SP has 9 active runs (e.g. 792054244438678, 1043718629216701, 954887386001216, 885354462740660); no walk submitted
E2E-01 R01 1280x800 BLOCKED same precondition; no walk submitted
Not done: asset hash and defaults endpoint check, journey.mjs --phase start, review, docs, Build MVP, run MVP. Also needed: the --tables list (catalog.schema.t1,...) is not in the brief.
Created assets to delete (D-33): none.
BLOCKED App SP jobs still running (9 runs); rerun when they finish, and supply --tables
