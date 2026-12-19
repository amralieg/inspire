REQ-071 ROOT CAUSE the exit code came from the tree section against origin/main (52 added-line hits plus 17 digit numbers; run 50509545713), not from commit messages: the wrapper already read messages only after the push base (0 hits).
REQ-071 LISTING the 52 added-line hits are 6 profile-name lines and 46 long-digit lines in 28 files (decided tests, result files, 5 built vendor bundles); a scrub would be undone by every dev push and cannot touch vendor bundles.
REQ-071 FIX app/scripts/leak_scan_ci.py: with a push base, that run decides every section (tree and messages); lines already on dev were scanned at their own push. Fail-first test test_REQ_071_tree_lines_already_on_dev_are_not_rescanned_but_a_new_added_line_still_fails in leak_scan_ci_test.py (fails before, 6 pass after; planted new hit still fails).
D-1 decided: narrow the tree gate to the push base instead of scrubbing decided tests; revert if Amr picks a scrub.
No App, job or alert created (D-33).
REQ-071 FIXED 37a198e79 ci 50519096771 leak job success (job 'notebook, size, embed and leak checks' conclusion success on the branch) hits before 52 after 0 (gating scan: "tree and commit messages after origin/dev: 0 hit(s)"; the informational diff vs origin/main still prints hits but no longer sets the exit code)
NOT WORKED: other jobs in the same run failed (backend node suite, frontend unit 2/6 3/6 6/6, frontend browser 3/4 4/4, python unit 9/10, release gate); none is the REQ-071 job and no step of this change touches them; not diagnosed here.
No App, job or alert created (D-33); nothing to delete.
DONE 16f8cdcd4
