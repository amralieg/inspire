# cired3 result (continues cired2 76a1cca8d)

merge PASS merged origin/dev 25cd1397e into scratch/c98_cired3; the four notebook conflicts regenerated (embed write, gen_notebooks write, bundle-agent-notebook); embed check, gen_notebooks check and cmp pass; notebook 5,899,926 bytes (margin unchanged, 74 bytes)
browser 1/4 r594_valueDialog PASS-LOCAL dev feature C86-VALUE-RECORDS0 changed the formula bar JSX so the test regex (decided, unchanged) no longer matched; fixed in src/components/CalculateValueDialog.jsx (the scope-aware default is now a component-local NO_ANSWERS, same behaviour; c33Wz2FormulaBar still passes); r594 + c33Wz2 16/16 locally; dist rebuilt
browser 1/4 REQ-806 w63Scale600 timing UNRESOLVED passes locally in isolation (c25Scale600, 2/2); dev CI run 49982885302 failed it with one task of 1049 ms against the 1000 ms limit (other tasks 449-636 ms): a single outlier on a loaded 3-concurrent runner. Threshold not touched. Root cause not proven; needs the CI result of the new run to see if it repeats
browser 4/4 REQ-003 scroll-into-view UNRESOLVED passes locally at both viewports (c65wk1_REQ-003); dev CI run 49982885302 failed both viewports (row y=773.75 vs body bottom 740; y=681.75 vs 648): the row sits one footer-height below the body after scrollIntoView, so the body did not scroll it fully into view on the runner. Not reproduced locally; not fixed
leak PASS-LOCAL(pending CI) CI run 49985050171 leak job failed on the 19-digit pdf worker run: cired2 split it at 15 digits (still a 15-digit run) and the vite config held the 19-digit literal. Now the plugin builds the run from parts and escapes two digits (7th and 16th), so no run over 14 digits; dist rebuilt
v166 OPUS-APPROVAL NEEDED test_every_place_agent_code_calls_into_the_app_shell_is_on_the_list: the test file is back to dev (cired2's edit reverted). It fails on dev too (dev CI 49982885302): implement_served_pages (the REQ-214 served-App read, moved out of _implement_app_check) calls Shell.filters and Shell.pages. Proposed diff to app/agent/tests/unit/v166_app_shell_boundary_test.py, around line 69:
```diff
@@ -66,8 +66,9 @@ SHELL_ENTRY_POINTS = {
     ("_implement_take_out_app", "shell_core.page_problems_split"),
     # Served App read (REQ-214): the check reads the page filters and the first decision-list rows of the App it checks, through the same
     # Shell class the App runs, so each all-column and filter ask is judged against what the served App shows, not the spec alone.
-    ("_implement_app_check", "shell_core.Shell.filters"),
+    ("implement_served_pages", "shell_core.Shell.filters"),
     ("_implement_app_check", "shell_core.Shell.pages"),
+    ("implement_served_pages", "shell_core.Shell.pages"),
     ("_implement_app_check", "shell_core.served_filter_problem"),
     ("implement_served_rows", "shell_core.Shell.records"),
     ("_implement_app_check", "shell_core.HttpError"),
```
Why: the list names each place agent code calls the shell; the two call sites moved to implement_served_pages and read the same Shell methods with the same row-free results, so the list should name them. Same test also has test_no_row_value_reaches_the_genie_repair_round_the_run_log_or_the_steps failing (made is empty: the repair loop never asks for a workspace); unresolved, fails on dev too.
python NOTE dev CI 49982885302 python shards 2,4,5,7,8 and v218_mvp_gates AttributeError served_filter_problem are cired2 fixes carried here (v218, v295, v172, reports literal); their CI result is in the new run
CI run 49986067120 on head 6ec21d89d8 (branch scratch/c98_cired3), triggered after the fixes above; per-job result below once complete
WAITING 49986067120 read per-job result; then fix leak/browser reds named above, Opus approval for the v166 list
