# ft23 result (branch scratch/c98_ft23, base origin/dev e098fb28f). No code change was needed; no live walk (a later walk builder does that).
REQ-144 ON-DEV 1a6a6e12f (rename field selects the whole name on open, useCaseRename.js:17); test app/frontend/test/ui/renameSelectAll.ui.test.mjs 1/1 pass (browser run on this build host; serverless CI run is the coordinator's)
REQ-155 ON-DEV 2b25e8aa7 + eb60aaa77 (card title reads the stored name; rename rewrites the stored Genie instruction in the same UPDATE); tests backend/test/useCaseName.test.js 13/13 pass, frontend/test/storedCardTitle.test.mjs 8/8 pass
REQ-149 ON-DEV cc692ba7b + acc438125 (Lakebase CREATE pre-check names the exact GRANT CREATE ON DATABASE; Permission Required dialog carries it as copyable SQL); tests agent/tests/unit/req149_lakebase_precheck_test.py + v146_lakebase_build_test.py 124/124 pass, frontend/test/optionalPermission.test.mjs + permissionBus.test.mjs 10/10 pass; live dialog display still needs a walk
REQ-147 ON-DEV 4e54a9aed + e29f8a058 + e80ada8d6 (zero-money and zero-result publish, zero-alert acceptance, zero drivers); tests rc13_zero_state/zero_result/zero_run 16/16, rc2_zero_alert_acceptance/rc2_zero_money/rc14_card_note 55/55, rc2_zero_drivers 8/8 pass; the live proofs named in the ledger (67f00dcb9, b53dcdb64) are rc7 commits, not ancestors of dev, so a live walk on dev is still owed
REQ-157 NOT-CODE (Amr decision D-SL-6C, 11-18: local-only branches stay on the Mac; the row is a process question, closed as checked, nothing to build)
Pre-push checks: noCompanyNames 11/11 pass; both notebook copies identical (cmp ok); bundle-agent-notebook.mjs leaves no diff.
Assets created: none (no App, job, alert, dashboard or Genie space). Skipped destructive steps: none.
DONE aed2616db
