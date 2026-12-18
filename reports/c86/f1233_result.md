# f1233 result (REQ-1233, regression of REQ-028)
REQ-1233 ALREADY-ON-DEV b6f7e02ff app/agent/tests/unit/v294_genie_short_answer_test.py (also f72623785, merge 7bcbff8f1; branch = origin/dev 13275e3df, no code change)
REQ-1233 ON-DEV: test_req1233_a_which_is_first_question_gets_a_line_not_a_table_of_five_rows is red on b6f7e02ff~1 shell_agent.py (1 failed) and green on origin/dev; test_req1233_a_list_question_still_gets_its_table keeps tables for list asks (green both); whole file 15 passed. Gates: noCompanyNames 11/11, notebook copies cmp-identical, bundle-agent-notebook leaves no diff.
Closing grep of the class: finish_text is the one place that strips tables (asks_one in shell_agent.py); no second answer path found.
REQ-1233 LIVE BLOCKED both viewports (1440x900, 1280x800): not walked. The Genie panel first answer needs an installed scratch App plus a built MVP (walkgenie.mjs on origin/scratch/c82_walkmvp2e); that needs a release build (assets tar about 350 MB, public PyPI host blocked by the egress firewall per the earlier wk766 report), an install, a discovery run and an MVP build, which does not fit the 2400 s budget or the 5-minute wait rule. Row stays DEV, not DONE.
Created: no Apps, jobs, alerts, dashboards or Genie spaces (nothing to clean up).
Not worked: live walk; Medium and below.
BLOCKED live walk of REQ-1233 needs a built-MVP scratch App on my-gcp (release build and install); code is on dev and tested
