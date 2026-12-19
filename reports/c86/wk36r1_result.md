# wk36 result (REQ-701), branch scratch/c98_wk36, base origin/dev f45dcc13f (contains 4ca26f988)
Build: dry-run v1.6.2-rc.9 from f45dcc13f (leak scan 0 hits, nothing published); installer run 832905001375380 on my-gcp onto the existing App inspire-c98-yreq092g (no App created or deleted; no my-adp/my-uae use).
REQ-701 NOT-WALKABLE no product surface: the row is a repo-docs ask (ledger copy + CLAUDE.md in the repo). Evidence: dev f45dcc13f carries app/docs/requirements/ledger.md (row REQ-701 present) and app/docs/CLAUDE.md; `node --test backend/test/repoLedger.test.js` from app/ = 4 tests, 4 pass, 0 fail (ledger carries latest asks, release flow republishes it, CLAUDE.md live-walk sections). Earlier results: reports/c86/c104w49_result.md (REQ-701 on dev).
Created for this walk (D-33): none (no App, job, alert, dashboard or Genie space created; installer job run 832905001375380 is the only run).
Continuation wk36r1: installer run 832905001375380 = TERMINATED:SUCCESS on my-gcp. `databricks apps get inspire-c98-yreq092g --profile my-gcp` = app_status RUNNING, compute ACTIVE, active deployment 01f1fbe431b018578d49bd5fe0632fd1 SUCCEEDED (bundle_20261219_193715).
Hash check: the deployed bundle's frontend/dist/index.html references assets/index-Cvo2vtHT.js and index-BHxzpTyg.css, the same as the build at e7bf0437d (all three index-* assets identical). Method: workspace export of the deployed bundle; the served URL needs OAuth and no token was minted, so the HTTP-served hash was not fetched.
REQ-701 NOT-WALKABLE unchanged (repo-docs row, no product surface); no browser walk or screenshots, none apply.
Created for this walk (D-33): none (no App, job, alert, dashboard or Genie space created; no run submitted in this session).
DONE 8477cdb72
