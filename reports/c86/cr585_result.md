REQ-585 ALREADY-ON-DEV 43b998d47 (origin/dev tip when checked; 40 REQ-585 commits on dev)
REQ-585 item 1 PASS app-side classifier first pass, notebook filter behind runtime.app_table_labels: c37_applabels_test.py (agent), c37AppTableLabels.test.js
REQ-585 item 2 PASS 10k scope bench c42_p0_10k_test.py 8/8; the in-run Discover time budget (c43_budget, a04_budget_reset) was removed on purpose by REQ-787/REQ-274 (1508b05d1), guarded by w35_no_discover_budget_test.py 2/2
REQ-585 item 3 PASS c41_match100_test.py (agent) with c37, c41_refvalue: 32 passed in one run
REQ-585 items 4,5 PASS rulings only, no code (gold labels, c32 shelved)
REQ-585 item 6 PASS Review tab shows accepted Match verdict: c46MatchAccepted.test.js
REQ-585 item 7 PASS c41_refvalue_test.py (in the 32 passed)
REQ-585 items 8,9 PASS c39LabelsUx.test.js, R9 n-of-N 43588c9bf (c37, c39, c46 node files: 23/23 pass)
REQ-585 item 10 ON-DEV be47d13b1 (U2-U4 flags; c47U2U4Lib.test.js not re-run here)
Checks: noCompanyNames 11/11; notebook copies cmp-identical; bundle leaves no diff.
No code change needed, so no APP commit. Not walked live (NOT-WALKED, no new code). Created no Apps, jobs or dashboards.
DONE 43b998d47
