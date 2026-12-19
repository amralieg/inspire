# cr250d result (REQ-250)

REQ-250 ALREADY-ON-DEV 4ad5700d2 app/agent/tests/unit/fx71_segment_companions_test.py: 7 passed, 0 failed on origin/dev 6e18ce464 (fix 4ad5700d2, test 63622dc3d; both in merge train D 3814bbfd0).
Root cause (already fixed on dev): page, dashboard and alert checks each used a different table list, so a page read a segment companion the run had not written, and the dashboard and alert checks called a companion the notebook writes beside the result "outside this use case". One list (implement_written_reads) now serves all three, and an unwritten companion is named as unwritten.
Fail-first: with the notebook and test from 63622dc3d (before the fix), 1 failed and 6 errors (implement_written_reads missing); on dev, 7 passed. Must-keep case: test_page_still_refuses_another_use_cases_companion_and_an_unrelated_table. Closing grep: test_no_check_is_handed_the_bare_allowed_list.
Checks: noCompanyNames 11 pass 0 fail; both notebook copies cmp-identical; bundle-agent-notebook leaves no diff. No app or agent change in this branch, so no APP commit. Not walked: live proof NOT-WALKED (no code change, and the Preview/Validate/Repair hold applies).
Created assets (D-33): none.
Open: the ledger row still says "waiting merge to dev and live walk"; the merge is done (3814bbfd0). The live walk of the segment explorer is NOT-WALKED here.

Re-verified by cr250dr1 on origin/dev 6e18ce464: fx71_segment_companions_test.py 7 passed, 0 failed (pytest + sqlglot from the internal proxy); with the notebook copies from 63622dc3d (parent of fix 4ad5700d2) 1 failed, 6 errors, so the test is red before the fix. noCompanyNames 11 pass 0 fail; both notebook copies cmp-identical; bundle-agent-notebook leaves no diff. Created assets (D-33): none.
DONE 0bcac299f
