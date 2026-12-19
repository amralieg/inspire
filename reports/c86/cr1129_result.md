# cr1129 result (REQ-1129, High issue)

REQ-1129 ALREADY-ON-DEV cbd61fded (ledger SUPERSEDED by REQ-1142, DONE by live walk on dev d3e8b1a94: "POST /api/run/check 403" was the walk persona lacking SELECT on the picked tables, a fixture grant, not a code defect). Code path: app/backend/server.js POST /api/run/check, refusal built from the read plan.
Test coverage on origin/dev febd13410 (3 files, 10 tests, 10 pass, 0 fail): c33Fail1ReviewLaunch.test.js (REQ-762, REQ-406: a table the caller cannot read is refused with a named `permissions` list of GRANTs, same at Review and launch), c38d02PersonB.test.js (refusal by policy), d00ReaderCalls.test.js (reader: run/check answers 200).
No code changed, so no fail-first test applies (no fix commit to be red before); no agent or UI change, so no notebook regeneration or frontend build. noCompanyNames.test.js: pass.
Live walk: NOT-WALKED (no code change; REQ-1142 walk already PASS). Created Apps, jobs, alerts, dashboards, Genie spaces: none.

DONE 56fd94017
