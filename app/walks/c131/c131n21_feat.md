STEP1 no py test file was written or cited in the first batch (node/frontend only), so no serverless py run was due for it
REQ-751 ALREADY-ON-DEV app/agent/tests/test_req751_data_journey.py (docs carry the data journey; exec PPTX free of it)
REQ-752-c27 ALREADY-ON-DEV app/frontend/test/ui/req752ScoreBox.ui.test.mjs (runs req545HeaderActions cases; GitHub CI only) walk spec app/scripts/live_walk/walk752c27.mjs, not submitted
REQ-754-c27 ALREADY-ON-DEV app/agent/tests/test_req753_754_deep_value.py
REQ-755-c27 ALREADY-ON-DEV app/agent/tests/test_req755_c27_candidate_contract.py (fixture level; the one live agent+App walk is still owed)
REQ-757-c27 ALREADY-ON-DEV app/agent/tests/test_req757_c27_usd_dbus_by_use_case.py (statement 6 on seeded Spark tables)
REQ-E2E-01 ALREADY-ON-DEV app/scripts/live_walk/test/reqE2E01MvpChain.test.mjs (27 cases pass locally; the live chain walk B05+B06 is owed)
REQ-BIG-01 ALREADY-ON-DEV app/backend/test/reqBig01InlineCap.test.js (needs npm ci; CI only; no >25 MiB dataset for a live walk)
REQ-1541 ALREADY-ON-DEV app/frontend/test/req1541ValueWizardLessText.test.mjs::REQ-1541 (code 745acc435; walk spec app/scripts/live_walk/walk1541.mjs, not submitted)
REQ-1542 ALREADY-ON-DEV app/frontend/test/ui/req1542ValueSideSteps.ui.test.mjs (code 7c8938bd1; walk spec app/scripts/live_walk/walk1542.mjs, not submitted)
REQ-1552 ALREADY-ON-DEV app/frontend/test/ui/req1552ValueCountsMatch.ui.test.mjs (browser test, GitHub CI only, no node_modules here; walk spec app/scripts/live_walk/walk1552.mjs, not submitted)
REQ-1554 ALREADY-ON-DEV app/frontend/test/req1554ExternalFactorsStep.test.mjs::REQ-1554 (code 745acc435 + 3150ac682 icons; walk spec app/scripts/live_walk/walk1554.mjs, not submitted)
SERVERLESS py run 1 my-aws 477196636509349 FAILED (import path in 754 test, local Spark master on serverless); fixed in cf33ca244, rerun my-aws run_id=540872382057506 SUCCESS (sha cf33ca244; the local-Spark case skips on serverless)
