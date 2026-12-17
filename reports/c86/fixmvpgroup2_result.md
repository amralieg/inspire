review11 item (1)+(3) C93-MVP-GROUPING-ID FIXED app/agent/agent/inspire_lib.py implement_drop_one_model_grouping (both copies, notebooks, bundle): reverted cb6dabc58 (the review's first option). _implement_route_vibe sets group_by to the vibe's Grouping before the drop runs, so the "vibe names all" branch was unreachable and no build-order test can fail on dev. Test removed with it: rc2_fix_group_models_test.py::test_c93_a_vibe_that_names_all (a spec the build path never produces); no decided test edited. The walk's stop stays closed by 58fbb3785. Closing grep: "vibe names all" / names_all -> no hits in inspire_lib.py or the test.
review11 item (4) PASS: merged origin/dev 09b029362 cleanly; rc2_fix_group_models_test 30 passed; noCompanyNames 9/9; cmp notebooks identical; bundle leaves no diff.
Still open (needs a live proof, not this branch): close C93-MVP-GROUPING-ID on 58fbb3785 with a re-walk of AI013UC003 on a build that holds it (mvprows).
Lines: src +4/-8 (inspire_lib.py, one copy), tests +0/-15 (vs fixmvpgroup1). No workspace assets created, nothing to delete.
Revert commit ada24d4d4.
DONE 9f2ff8cb2
