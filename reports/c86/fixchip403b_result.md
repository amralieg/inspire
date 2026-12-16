C93-CHIP-GENIE403 review4 CHANGES, from 0bbfced8b. Live walks were a non-goal.
F1 PASS a Genie 403 reaches the waiting-for-access path again: shell_db.py reverted to its pre-mitigation form (raw error kept, so it matches NO_ACCESS and the router returns 200 with owners and grants); NO_ACCESS also matches "delegated credentials" and "permission to use the space"; raw cause logged server-side as [APP-GENIE-ACCESS FIRED] (shell_core.genie_refusal).
F2 PASS the poll GET is covered: a 403 raised by the poll and a FAILED message carrying the denial both go through genie_refusal, and a FAILED denial is raised as a refusal so the route returns the waiting body.
F3 PASS GENIE_DENIED, GENIE_DENIED_TEXT and genie_access_text deleted; NO_ACCESS reused. Closing grep for those names over app/: no hits.
F4 PASS the copy is the existing waiting text that names "This App" and never "you" (tested for auth sp and user).
TEST f12_genie_answer_test.py::test_a_genie_credentials_denial_reaches_the_waiting_for_access_state_with_its_raw_cause_logged: 6 cases (ask, poll, failed x auth sp, user) on the real Workspace; on 0bbfced8b sources it fails (sp/ask answers 502), on the fix 13 passed. v236_waiting_for_access plus v211: 48 passed, 1 failed (test_a_related_question_passes_the_same_check) which fails the same on 0bbfced8b, not touched.
CHECKS noCompanyNames 9 pass; both notebook copies identical; bundle-agent-notebook leaves no diff (app shell files are not embedded in the notebooks); no frontend change. Lines: src +18/-3 net against the pre-mitigation shell_db (shell_db back to dev), tests +40/-16.
CLEANUP D-33: created no workspace assets, nothing to delete.
DONE 740509531
