# q071m result (REQ-071, High)

Before (merged branch, dev ledger): leak_scan_ci_test::test_the_published_ledger_carries_no_scratch_catalog_app_or_person_names FAILED, 9 line hits (329, 341, 384, 783, 784, 897 ...; brief's 331..899 are the same rows at a different ledger revision). Flagged: suffixed scratch catalogs, joined owner-prefixed catalog names, dotted sign-in handle, App ids (app-xxxxxx).
Root cause: ledger_publish.py SCRATCH_CATALOG matched only the exact bare owner token (word-bounded), SCRATCH_APP only inspire-* names, and no rule existed for the dotted handle.
Fix: SCRATCH_CATALOG masks the owner token with any suffix (underscore/joined forms), new SCRATCH_PERSON masks the dotted/separated handle ("a user"), SCRATCH_APP also masks the platform id shape app-<6 chars>; the public repo owner handle is kept. No real names in code (built from pieces).
Fail-first: ledger_leak_gate_test.py new test_req071_owner_handle_and_catalog_variants_are_masked (3 cases) + must-keep case: 3 failed before the fix, pass after. Same file otherwise 35 pass before.
Dry run: ledger_publish.sanitize() over the current ledger text leaves 0 matches of the leak-test shapes and 0 find_leaks (masked: 2 App ids, 5 catalogs, 2 handles).
After on this branch: ledger_leak_gate_test + leak_scan_ci_test 40 pass, 3 fail; the 3 failures read the committed ledger.md (not hand-edited, per brief) and go green when the coordinator republishes with this publisher: leak_scan_ci ledger test, ledger_leak_gate public-files test, and its --check test.
Merge: ledger.md conflict resolved by keeping dev's version unchanged. noCompanyNames 11 pass; notebook cmp ok, bundle no diff.
Name classes now masked: scratch catalog (owner-prefixed, any suffix), owner sign-in handle (dotted/separated), scratch App (inspire-* and app-<id>), plus existing workspace/uae catalogs.
NOT-WALKABLE: publisher/CI row, no App installed, nothing to delete (D-33).
REQ-071 PASS publisher fix commit 30033b397 (ledger republish by coordinator pending)
DONE ed9066b8d
