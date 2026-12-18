# q238n: REQ-238 (High)

Already on dev: implement_use_case_root / implement_use_case_table (app/inspire_lib.py, mirrored in app/agent/agent/inspire_lib.py) treat __candidate and __v<N> views as part of the use case. Every ownership check calls it (closing grep: lines 19739, 22289/22295, 23889, 28490, 64797). Earlier result on remote: scratch/c98_q238 (2cc83c01e) NOT-WALKABLE, no code change.
Missing: nothing in code. No code change, so no new fail-first test (the existing tests in rc2_fix_use_case_views_test.py already cover it).

REQ-238 PASS (code and unit evidence) origin/dev 86ad7a2fa; app/agent/tests/unit/rc2_fix_use_case_views_test.py 23 passed (needs sqlglot; 21 passed without it, 2 fail only on ModuleNotFoundError: sqlglot).
REQ-238 1440x900 NOT-WALKABLE no UI surface. The row is a backend ownership check inside the Genie Agent of a vibe-keep side App (__v<N> output); it can only be reached by a full discovery plus MVP build, with no screen to screenshot. The unit tests above, run against the real agent notebook namespace, are the proof.
REQ-238 1280x800 NOT-WALKABLE same reason as 1440x900.
Pre-push checks: noCompanyNames 11 pass 0 fail; cmp of the two agent notebooks ok; bundle-agent-notebook leaves no diff. No App, job, alert, dashboard or Genie space was created, so D-33 has nothing to delete.
DONE 665099014
