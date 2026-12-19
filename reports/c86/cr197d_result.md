REQ-197 ALREADY-ON-DEV 6e18ce464 (fix e80ada8d6, call sites inspire_lib.py _implement_restore_live_views x3) app/agent/tests/unit/rc2_fix_failed_rebuild_test.py + rc2_fix_versioned_views_test.py + rc2_fix_versioned_cleanup_test.py: 17 passed, 0 failed (local, python venv). A build that does not publish restores the App's saved live scope views and re-grants its readers; the named test covers the failed-rebuild case (existing test, no new test needed).
NOT-WALKED: live walk not run (row is NOT-WALKABLE per ledger; L-gen/L-fix holds bar rebuild runs). The in-round window is REQ-202, separate.
Note: b90f2193a (q197n) is a docs-only commit on its scratch branch; nothing code-wise to merge.
Branch: brief named scratch/c98_cr197d (setup) and scratch/c98_cr197 (task); both pushed at the same sha.
Created assets: none (no App, job, alert, dashboard or Genie space).
DONE cc75d6a5d
