# h250: REQ-250 (High), segment explorer reads only the use case's own companion tables
Step 1: origin/dev 32288d39c already satisfies the row. implement_written_reads (app/agent/agent/inspire_lib.py:32987) gives the App fit check, dashboard check and alert check one allowed list; call sites 28310, 28317, 66194, 67114; bundled notebook has 5 hits, both notebook copies cmp-equal. Landed by 4ad5700d2 + 63622dc3d, extended by 0e23463ba and f72623785, merge train D 3814bbfd0. Earlier sessions q250s and q250n reached the same finding.
REQ-250 PASS-BY-TEST 32288d39c: fx71_segment_companions_test, c46_left_out_companion_test, rc2_fix_app_fit_companions_test 13 passed (sqlglot in a venv); noCompanyNames 11 pass 0 fail; bundle-agent-notebook.mjs leaves no diff. No code change made.
REQ-250 NOT-WALKABLE: acceptance "N06-U01 App publishes" needs a full discovery and MVP build on a scratch install; no walk script covers it and a run exceeds the 5 min REQ-1088 limit. Not verified live; the row stays HANDOFF for a coordinator-scheduled N06-U01 publish run.
Not worked on: live N06-U01 publish proof; Medium/Low rows.
D-33: nothing created on any workspace (no App, job, alert, dashboard or Genie space).
DONE 215c27b82974dc6e3a6c45202d9d20676a86b6d9
