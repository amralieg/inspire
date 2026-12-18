# wk1 result (origin/dev e098fb28f, branch scratch/c98_wk1)
Setup: release built locally from dev (assets tar reused from the walkdev98 folder, same commit, pins checked by release.py), scratch App inspire-c98-wk1 on my-gcp. The App did not exist before, so no job of its service principal was running.
REQ-1223 BLOCKED not walked: the brief's row text is empty and REQ-1223 appears nowhere in the repo, its ledger or its history
REQ-1414 BLOCKED not walked: same, REQ-1414 appears nowhere in the repo, its ledger or its history
REQ-1396 BLOCKED not walked yet: waiting for the install
REQ-417 BLOCKED not walked yet: waiting for the install
REQ-472 BLOCKED not walked yet: waiting for the install
REQ-578 BLOCKED not walked yet: waiting for the install
Created (D-33, to delete before DONE): App inspire-c98-wk1; schema c98_wk1_inst in an existing catalog; workspace folder inspire-install-c98-wk1; walks folder (later); any dbx_inspire_ai_* job the walk creates.
Install run 139111631040412 TERMINATED SUCCESS; App RUNNING at inspire-c98-wk1 (my-gcp). Wizard-skipped proof and REQ-417/472/578 row definitions still to do (their ledger text is not in the repo; REQ-472 = value case-plan model calls, REQ-578 = Match Use Cases).
WAITING 576997858879373 REQ-1396 walk (walk1396a.mjs, results in /Workspace/Users/amr.ali@databricks.com/c98-wk1-walks/wk1_20261218T015255Z): export results, record PASS/FAIL, then prove wizard skipped, walk 472/578, D-33 cleanup
