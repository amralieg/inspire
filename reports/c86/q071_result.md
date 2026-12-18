# q071 result (REQ-071, High)

Finding: origin/dev only partly satisfied the row. The commit-message half landed (leak step reads messages after dev: 0 hits on dev run 50337176236). The tree-diff half still failed: 6 ledger rows added vs main quote scratch catalog names, an App id and a sign-in handle (rows 138, 150, 185, 478, 479, 558), so the leak step exits 1 on every dev push (runs 50334909296, 50337176236).
Root cause: ledger prose copied raw scratch identifiers. Fix: neutral placeholders in those 6 lines; test_the_published_ledger_carries_no_scratch_catalog_app_or_person_names (leak_scan_ci_test.py) fails before (6 lines) and passes after. Closing grep on ledger.md for those shapes: 0.

REQ-071 FIXED scratch/c98_q071 53190cfaf leak_scan_ci_test.py 5 pass, ledger test failed before the scrub (6 lines) and passes after; live proof = the CI leak job green on the next dev push after the coordinator merges
NOT-WALKABLE the row is a CI step, not a UI feature; no App installed, nothing to delete (D-33)
DONE 53190cfaf
