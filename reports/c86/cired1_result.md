cause A (python unit 5/10, v169 one_redaction: unredacted page read error in implement_served_pages) FIXED by cherry-pick of fix1396a a7960c0a1 and 1d7a22b16 (REQ-1396); the v220 demo chat test shipped in the same pair.
cause B (python unit 2/10, 5/10, 8/10: ImplementAppCheckStopped, AttributeError 'SimpleNamespace' has no 'served_filter_problem') BLOCKED: tests/unit/v218_pareto_entity_test.py:219 builds a fake shell_core without served_filter_problem, which the code reads at inspire_lib.py (implement_served_pages call). Fix is a fixture change, needs Opus-approved D-n; same fake seen in v218_mvp_gates_test and v166 test_the_check_reads_lakebase_rows.
cause C (python unit 2/10 v166:363 and v172:684,799 call-site lists) BLOCKED/UNINVESTIGATED: new call site shell_core.Shell.filters not in the decided lists in v166_app_shell_boundary_test.py; v172 same class. A list edit is a test change.
cause D (python unit 4/10 v198:84: agent notebook 5,900,963 bytes, within 100,000 of the cap) NOT FIXED: needs about 100 kB removed from the notebook; not started.
cause E (python unit 7/10 v295:72, NameError 'Turn' not in stderr) NOT INVESTIGATED.
cause F (backend node suite: exactJsonSites.test.js:88 deep-equal on the JSON.parse site list) NOT INVESTIGATED.
cause G (frontend 1/4: r594_valueDialog.ui.test.mjs:68 'formula bar needs no read plan'; w63Scale600.ui.test.mjs:39 ran 1079 ms and :55 ran 1084 ms, bar 3000 ms; reading shows timing near 1 s, not the bar) NOT INVESTIGATED.
cause H (notebook, size, embed and leak checks) CORRECTION to the coordinator lead: LEAK_SCAN_PY EXISTS as a repo secret (gh secret list shows it, set 2026-11-13); the step ran the scan: diff vs origin/main 5 hit(s), 1 new non-synthetic 15-19 digit number, 4 unpushed commit messages hit(s). The job fails on real scan hits (dev vs main), not a missing secret. Hits are in the secret scan script's output; not fixed.
release gate: aggregate of backend, frontend, python-unit, checks; no separate cause.
run 49958008532 (fix/c96_fix806v): rerun --failed issued; app_shell web 1/4 and frontend browser 4/4 still in progress at write time; comparison pending.
Not worked on: causes C-G, size cap, leak hits.
WAITING 49969058287 compare rerun of 49958008532 (app_shell web 1/4, frontend browser 4/4) once finished; causes B-H still open
BLOCKED time budget 2400s exhausted before the 2nd round (run 49969058287 red: leak, size, python 2/4/5/7/8, node, frontend 1/4 and 4/4); only the v169 fix is on the branch; a fresh builder with a new budget must take leak hits, size cap, then python, node, frontend
