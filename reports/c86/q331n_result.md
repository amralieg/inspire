REQ-331 FIXED scratch/c98_q331n 462bccec2 (already on dev: guard landed in e80ada8d6, builder q331 result 4b36ce272 confirmed it): rc2_choice_guard_test.py + f20_grouping_repair_test.py, 20 passed, 0 failed, run locally on origin/dev 462bccec2.
REQ-331 sites: implement_choice_changes defined at app/agent/agent/inspire_lib.py:19450, single call site at :63734 (closing grep: git grep -n "implement_choice_changes(" -- app/agent/agent/inspire_lib.py). No code change needed.
REQ-331 NOT-WALKABLE: the row needs a Genie failure mid-repair, which a scratch App cannot force; the passing tests on dev are the proof. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
DONE e57cf7178071297941425cda25c50e63846e15f9
