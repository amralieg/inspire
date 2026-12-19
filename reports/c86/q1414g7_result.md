# q1414g7 result (REQ-1414)
Step 1: origin/dev (0c118ff2a) already contains fix f72623785 (merge 7bcbff8f1): implement_app_page_sources skips a result table's companions, so no App-owned scope view rewrites the card dataset read. Fail-first test: app/agent/tests/unit/c47_shared_app_sibling_page_test.py. No new code from this branch.
Prior live evidence (reports/c86/q1414_result.md on scratch/c98_q1414, c34be38e3): build 13275e3df, MVP build SUCCESS (run 689113664025119), q1 PASS at both viewports; q2 unproven because of a separate Genie space failure (needs its own row).
Proof run: serverless py suite, test file c47_shared_app_sibling_page_test.py, on my-aws at origin/dev 0c118ff2a, run 519171182695415.
No App, job, alert, dashboard or Genie space created by this session (D-33: nothing to delete). No walk (REQ-1414 is a build-time page check; REQ-AUD-16).
REQ-1414 FIXED 7bcbff8f1 on origin/dev (fix f72623785); proof run 519171182695415 pending
WAITING 519171182695415 my-aws read the run result; if the test passes write "DONE 0c118ff2a" with the run id, if it fails record FAIL with the error line
