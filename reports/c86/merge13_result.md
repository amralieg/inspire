# merge13 result (WIP, time budget reached)
| branch | status | REQ |
|---|---|---|
| m766r14 mrg253 q071m q095r1 q096r1 q104r7 q1123r3sr4 q119r7 q125r2 q128r1 q141sr10 q1457sr6s q1460r4 q1468vr4 q171r15 q232 q251 q251n q253 q269n q269rb q301nr2 q311r1 q313r3 q350r3 | MERGED (generated-file conflicts took dev side) | REQ-1454, REQ-1462 |
| q0847, q0847n | SKIPPED conflict app/scripts/ledger_publish.py (dev's REQ-071 patterns cover app-id/handle; labels differ) | |
| q089r4, q091r4, q092r2 | SKIPPED add/add conflict, only change is a walk script dev already carries (walk089/091/092.mjs) | |
| q1170m, q1170r11 | SKIPPED conflict live_walk/journey.mjs, walkpick.mjs (+ sourceAccess.js for q1170m) | |
| q1177r10 | SKIPPED conflict app/backend/server.js, valueTotalsMeasured.test.js | |
| q1257 | SKIPPED conflict app/frontend/test/c66Wave812Labels.test.mjs | |
| q175r5 | SKIPPED conflict live_walk/journey.mjs, walkpick.mjs | |
| q248n, q248rb | SKIPPED conflict live_walk/walk489.mjs | |
| q298 | SKIPPED conflict agent notebook / inspire_lib.py (real, not an embed pin) | |

Not done: embed write --build failed (npm run build exit 127: frontend node_modules not installed), so app_shell.b64, frontend dist, notebook pins are NOT regenerated; cmp/size/ast checks, merged branches' tests and noCompanyNames not run. bundle-agent-notebook.mjs leaves no diff. No Apps/jobs created.
Next: npm ci in app/frontend via the internal proxy, embed write --build, bundle, cmp/ast/size, run tests, commit.
BLOCKED time budget reached before regeneration and tests (merges pushed as WIP)
