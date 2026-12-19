# merge12 (REQ-1454, REQ-1462)
Base origin/dev fb6fad74e. All 29 candidates had last line DONE.

| branch | MERGED/SKIPPED (reason) | REQ ids |
|---|---|---|
| a1170rb | MERGED (live_walk walkpick/journey/test conflicts: both intents kept) | REQ-1170 |
| a1177rb | MERGED (valueCasePlan.js + valueCasePlanLiveBasis.test.js conflicts: dev's newer REQ-768 guess rule kept, branch's older variant dropped) | REQ-768 |
| c104fx02 | MERGED | c104fx02 |
| c104fx04 | MERGED (generated files and ledger.md rows: dev side; ledger rows from branch carried an owner name, dev's sanitized rows kept) | c104fx04 |
| c104w103r1 c104w11r4 | MERGED | |
| c104w18r5 | MERGED (mvp.mjs: free-name click kept plus dev's diagnostic throw) | |
| c104w23r1 c104w24r3 c104w28r2 c104w34 c104w36r2 c104w37r1sr1 c104w38r1 c104w44 c104w46r11 c104w48r2 c104w62r5 c104w65r7 | MERGED clean | |
| f037 | MERGED (frontend dist conflicts: dev side, rebuilt) | |
| f1457 | MERGED (implementRoutes.js: dev's parseExactJson kept over JSON.parse) | |
| f329 | MERGED (INSPIRE_LIB_SHA256 pins: dev side, regenerated) | |
| fix096r2 fix1466r1 fix1468 fix483r14 | MERGED clean | |
| fix472 | MERGED (valueBulk.js needsAutoValue: dev's stricter origin rule kept; dist rebuilt) | REQ-472 |
| fix768csr6 | SKIPPED (merge tree identical to tip: change already carried) | REQ-768 |
| fixci011r26 | SKIPPED (real source conflicts: app/backend/lib/ucReads.js, app/scripts/ledger_publish.py, app/scripts/live_walk/README.md, app/shared/value_case_plan_fixtures.json (expected-value fixtures), app/docs/requirements/ledger.md; its own result lists decided tests left failing) | REQ-277, REQ-418 |

Dropped hunks (no assertion/threshold/expected-value hunk of an existing test was taken): the older a1177rb REQ-768 variant and fixci011r26's fixture changes.

## Checks
- Regenerated: embed write (--build), embed write --notebook, gen_notebooks write, bundle-agent-notebook, npm run build (frontend). embed check: "app_shell.b64 and the notebook pins match the repo". Bundle leaves empty diff; both notebooks cmp-identical, 5,872,672 B each (< 6,000,000); every code cell ast.parse clean in all 6 notebooks (first-line magics only).
- Raw pass counts (node --test):
  - noCompanyNames + valueTotalsMeasured + implementAlertRecipients: 21 pass / 0 fail
  - rowwalkExpectedBad + c68AgentSidecar + runSummary: 10 / 0
  - c33Wz4Marketplace + req507MacroSources + showcaseFallbacks2: 18 / 0
  - appReadsUser + c47SourceGrantRows: 17 / 0
  - walkpick + valueBulk + thirdPartyNotices: 35 / 0
  - valueCasePlanLiveBasis: ran in a group of 16 (15 pass; the one fail was missing backend deps, fixed by npm ci in app/backend, appReadsUser then 5/5 in its rerun)
- Failures also red on dev: none. First-run failures were missing app/backend node_modules and one load-induced timeout in walkpick (load avg ~100); all green on rerun.
- NOT run locally: frontend browser UI tests (launchReads, c24ExcelGroups, c33*, buildUnreadableSourceNext, start, valueRunKinds); the coordinator runs full CI on serverless. No live walks, no App, job or dashboard created (D-33: nothing to delete).

DONE 8003bc2b42bc88c94af454173b0b7d72e449c727
