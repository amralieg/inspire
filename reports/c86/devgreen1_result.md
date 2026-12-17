# devgreen1 result (branch scratch/c98_devgreen1 from origin/dev e098fb28f; CI run 50038280087)
No product fix was made: the 3000s budget was spent on diagnosis (a tool call stalled ~40 min). Every row below is STILL-RED unless marked SKIPPED. No fix commit, no CI dispatch (gh workflow run ci not attempted).
v166_app_shell_boundary_test (python 3/10) SKIPPED fixed by cired4/revstale1 (D-C98-1 list edit)
leak/checks job (notebook, size, embed and leak checks) SKIPPED cired4 fixes (reports/ folder, pdf worker digit run)
c92MissingTable500 (b) must-keep 403 (backend) SKIPPED awaits Amr, REQ-1410 vs 403
implementTableReads 403 body (backend: "a Databricks AI notebook run checks only the chosen use cases tables...", "a run skips a chosen table the App cannot read...") SKIPPED awaits Amr, REQ-406
personReads x2 ("a strategy or use case file the App cannot read refuses the run (REQ-418)" + one more) SKIPPED awaits Amr, REQ-406
v218_mvp_gates_test::test_a_held_note_never_fails_the_check... (python 5/10) STILL-RED ImplementAppCheckStopped: AttributeError SimpleNamespace has no attribute served_filter_problem; the offline App-check harness builds shell_core as a SimpleNamespace without served_filter_problem, added by 02540d99b/16c9463ae. Fix: pass served_filter_problem through in tests/inspire_offline.py (harness, not an assertion) or the product call; one root cause for 4 tests
v218_pareto_entity_test::test_the_real_app_check_splits_on_lakebase... (python 7/10) STILL-RED same served_filter_problem cause
python 3/10 genie-repair/v130 "page n01_u01: a Lakebase read named" ImplementAppCheckStopped STILL-RED same served_filter_problem cause
v130_genie_value_test:2243 round 36 Pareto halo tickets count (python 3/10) STILL-RED not diagnosed
v172_message_interpolation_gate_test (python 2/10, 11 failures: the redaction/reviewed-list test and 10 probe cases) STILL-RED not diagnosed; probes expect the gate to flag raises quoting reply/status, so the gate scan itself is broken for new code shape (likely a changed helper name)
v295_app_shell_build_name_error_test::test_dropping_the_quotes_from_the_turn_annotation... (python 9/10) STILL-RED expects "NameError: name 'Turn' is not defined" in the traceback; on Python 3.14 annotations are lazy so no NameError is raised. Fix: make the probe force evaluation (annotationlib / typing.get_type_hints), product code unchanged
v198_notebook_assets_out_test size cap (python 4/10) STILL-RED agent notebook 5,905,109 bytes, within 100,000 of the cap; needs a size cut in the bundled notebook, not a cap raise
frontend unit c44Brand REQ-628 (frontend unit 2/6) STILL-RED backend/lib/agentPublish.js:103 message says "not this build of Inspire"; fix: reword to the product name used elsewhere (go/inspire) in that message and its test expectation stays
backend "the backend reads agent JSON only through parseExactJson; every other JSON.parse is named here" STILL-RED a new JSON.parse call site needs routing through parseExactJson or listing
browser 1/4 T-594-a-04 formula bar under dialog title STILL-RED not diagnosed
browser 2/4 REQ-095 Value across runs above all-runs stats STILL-RED not diagnosed
browser 4/4 REQ-003 Review & build scrolls to last option at 1280x800 STILL-RED cired4 also saw it fail only on the runner, not reproduced
CI run for this branch: none dispatched. Python env: no pytest installed on this Arclet (install from the proxy before a local run).
BLOCKED time budget spent on diagnosis; next session fixes served_filter_problem (4 tests), v295, REQ-628 text, parseExactJson first
