C93-ZIP-UNPACK-review3 PASS test_split_upload 18 pass (parent 16 pass + 2 new fail); code commit e1f7e9490; app/agent/release/rc_install.py stage_zip and copy_code deleted, zip goes through split_upload; rc_stage_remote.py runs the shared rc_install.JOIN_BODY (passed as notebook param), covered by test_rc_stage_remote_zip_uses_the_shared_join
Closing grep: one sha-checked join (JOIN_BODY in rc_install.py:~125); no stage_zip/copy_code; only other copyfile is rc_stage_remote.py:60 writing the .part001 that JOIN_BODY joins.
Note: the two old stage_zip tests asserted the .bin/zip_restore names of the deleted function; replaced by split_upload equivalents with the same invariants (no .zip upload name, identical bytes, mismatch keeps part and writes no target). Needs Opus review as D-decision.
Guards: noCompanyNames pass, ipynb cmp ok, bundle leaves no diff. No live walk (non-goal). Assets created: none (D-33).
DONE e1f7e9490
