REQ-071 ROOT CAUSE the exit code came from the tree section against origin/main (52 added-line hits plus 17 digit numbers; run 50509545713), not from commit messages: the wrapper already read messages only after the push base (0 hits).
REQ-071 LISTING the 52 added-line hits are 6 profile-name lines and 46 long-digit lines in 28 files (decided tests, result files, 5 built vendor bundles); a scrub would be undone by every dev push and cannot touch vendor bundles.
REQ-071 FIX app/scripts/leak_scan_ci.py: with a push base, that run decides every section (tree and messages); lines already on dev were scanned at their own push. Fail-first test test_REQ_071_tree_lines_already_on_dev_are_not_rescanned_but_a_new_added_line_still_fails in leak_scan_ci_test.py (fails before, 6 pass after; planted new hit still fails).
D-1 decided: narrow the tree gate to the push base instead of scrubbing decided tests; revert if Amr picks a scrub.
No App, job or alert created (D-33).
WAITING 50519096771 github-ci read job 'notebook, size, embed and leak checks' (gh run view 50519096771 -R amralieg/inspire --json jobs), then write the REQ-071 FIXED line with hits before 52 after <n> and DONE <sha>
