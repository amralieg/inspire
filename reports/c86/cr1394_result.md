REQ-1394 ALREADY-ON-DEV 4394efb29 (merged to dev in 2c76dbdb6; checked on origin/dev 5936e0b6b): app/agent/tests/unit/rc2_fix_genie_grouping_test.py::test_a_no_page_left_reason_keeps_the_page_problem_that_set_every_page_aside and app/agent/tests/unit/r48_set_aside_test.py, 15 passed, 0 failed (2 files). The same test is red on 4394efb29~1 (1 failed) and green on dev.
Root cause: shell_core.load_app refuses the App with "no page is left to show; <page problem>" when every page is set aside, and implement_short_reason cut the status at "; ", so the page problem was dropped. The fix keeps the page problem in the status. Only that one site cuts the reason (grep: implement_short_reason in inspire_lib.py).
No code change in this branch; no App, job or alert created (D-33: nothing to clean).
NOT-WALKED: the live MVP walk (walk634) is still pending and was not run here (no new runs on my-gcp/my-uae/my-adp; no App create).
DONE fcf33674d
