# cr445 result (REQ-445)

REQ-445 NOT-WALKED: umbrella live campaign row (build/vibe/Genie-in-App/control tower/alerts/uninstall from Build page, value vs SQL, results, setup), ledger status "starts per REQ-446" (live run only after all feature bugs are done and 0 open bugs). It names no single code defect and no test file; dev has no briefs/live_catalog_final.md.
REQ-445 CODE-ON-DEV (parts that landed, by commit, not re-proven here): 75716e6a0 + 3f4084574 (One-by-One decisions, value chip), 6dbc404f1 + c1e269ad9 (generated App shell 500 fix, stdlib HTTP client), 76ac6a9d3 (walk W03 pick). Uninstall-from-Build tests exist on dev: app/agent/tests/unit/req800_uninstall_leaves_nothing_test.py, req414c_run_and_uninstall_test.py, app/backend/test/buildNext.test.js.
NOT RUN: those tests could not run on this Arclet (pytest not installed, no node_modules in the clone); pass counts unknown. No serverless run submitted (node-suite CI hold; REQ-1462 one row per builder).
NOT CHANGED: no app or agent code, no new test, no live App touched, nothing created (D-33 list: none).
Next for the coordinator: run the three uninstall tests on my-aws serverless or GitHub CI for dev, and schedule the live campaign rows per REQ-446.

BLOCKED REQ-445 is a live campaign gated on REQ-446, with no code defect to fix on this branch
