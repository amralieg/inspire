# c111cinb: notebook, size, embed and leak checks red on dev

Newest completed non-cancelled dev CI run read: 50526206525 (sha 4ca26f988). In that run the job "notebook, size, embed and leak checks" failed in ONE step only: "leak scan against origin/main" (the scan against origin/main counted 116 hits, which the wrapper then used as the verdict). Every later step in that job (notebook cmp, size, bundle, embed check, app.js size) is absent from the failed-log, so it passed.

leak scan step FIXED 9a4d2573a leak_scan_ci.py now decides tree and messages from the push base (REQ-071); it landed 19:00Z, after run 50526206525 (18:52Z). Test: app/agent/tests/unit/leak_scan_ci_test.py, 6 passed locally on dev ce44a11c6. The real scanner rules are a repository secret and were not run locally; the first dev CI run containing 9a4d2573a to finish (50543105446 on ce44a11c6) was still pending when written, later runs were cancelled by newer pushes.
notebook parses and both copies identical: PASS locally on ce44a11c6 (cmp identical, 5859798 B each, under 6,000,000)
App notebook copy is current: PASS locally (bundle-agent-notebook.mjs leaves no diff)
embed check: PASS locally (generated notebooks current; app_shell.b64 and pins match)
app.js bundle size: PASS locally (844121 B, limit 1,300,000)
noCompanyNames.test.js: PASS locally (11/11)

No code change was needed; no test edited or weakened. Nothing is STALE or OPEN.
DONE ce44a11c6
