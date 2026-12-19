# c104w108r1 (continues c104w108) (REQ-AUD-15, REQ-AUD-16, REQ-AUD-17)
Branch scratch/c98_c104w108 from origin/dev aa1381c5c; no earlier builder branch or commit names these rows.
REQ-AUD-15 BLOCKED not a product row: ledger says legal document edits, "not product code; tracked here only"; nothing to build or walk; no change made.
REQ-AUD-16 PENDING-WALK fix on branch commit 16bf77d4734a (CLAUDE.md live-walk section: walk is the last step before hand-off); test in backend/test/repoLedger.test.js fails without the CLAUDE.md change (1 fail) and passes with it (14 pass with noCompanyNames); not on dev before (grep of CLAUDE.md: no rule).
REQ-AUD-17 PENDING-WALK same commit (CLAUDE.md: ETA means all work done and all green; unknown ETA names the missing input).
Lines added/removed: src 4/0 (CLAUDE.md), tests 9/0.
Build: dry-run v1.6.2-rc.9 of 16bf77d4734a, 0 leak hits; installer run 89148693126583 on my-gcp, scratch App inspire-c98-c104w108, catalog amrali_wwi.
Not done: no fixture schema or Discover run (rows need no data); wizard-skipped proof, served-hash and screenshots wait for the install.
D-33 cleanup pending: App inspire-c98-c104w108, workspace folder c98c104w108.
Resubmit: run 89148693126583 on my-gcp failed with RuntimeError "App compute did not reach ACTIVE after 5 minutes (still STARTING)" in step_create_app_and_find_sp (infrastructure, not product). Rebuilt dry-run v1.6.2-rc.9 of the same head (0 leak hits) and resubmitted once on my-adp (catalog amrali_semunity, App inspire-c98-c104w108r1, workspace folder c98c104w108r1, settings ~/rcset_c104w108r1.json).
Old my-gcp App inspire-c98-c104w108 and folder c98c104w108: D-33 delete pending.
WAITING 1041391545954467 my-adp when the installer run ends: check the defaults endpoint shows the wizard skipped, walk the live-walk rule rows (REQ-AUD-16, REQ-AUD-17) at 1440x900 and 1280x800, record served asset hash and screenshots, D-33 delete of both Apps and folders, then DONE <sha>
