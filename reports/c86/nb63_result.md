REQ-527 ON-DEV 0b784f894 test app/agent/tests/unit/rc2_app_scope_sources_test.py PASS (4 passed; includes test_a_generated_app_binds_the_chat_models_inspire_found_so_genie_can_answer); REQ-506 overhaul tests d506_value_leaders_test.py + d506_genie_blocks_test.py 21 passed (pytest via uv, local, 2 runs of at most 3 files)
REQ-527 evidence: live walk PASS at 1440x900 and 1280x800 on build index-DCl4bUAC (walk run 891949121162087, hash run 964080527922356, my-gcp), recorded on origin/scratch/c98_hb07r3 commit 5a0e2d12e; the ledger row is the coordinator's to flip.
Checks: noCompanyNames 11 pass 0 fail; agent notebook copies cmp-identical; bundle-agent-notebook leaves no diff.
Not run: node UI tests d506_* (need Playwright/browser; serverless node hold D-G13-14); no new GitHub CI run cited. No code change, so no new test. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). Ledger untouched.
DONE 6ac24ad9a
