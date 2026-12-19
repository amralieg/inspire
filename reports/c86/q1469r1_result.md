# q1469r1 result (REQ-1469)

Carried over from q1469:
REQ-1469 FIXED scratch/c98_q1469 77bd37ab8 unit test fail-first/pass; launcher forwards 20_readable_tables and 21_metadata_snapshot to the child run

Run 813568777489772 (my-aws, walk q1469nsr10) FAILED at L03 only (L01 PASS, L02 PASS, L03 FAIL "has no use cases", L04-L07 BLOCKED). Not infrastructure: setup passed on both attempts.
- The product fix works live: the child run 938123883353261 received params 20 and 21 and finished SUCCESS with 18 use cases (session 9089171014771034315, status ready, 100%, completed 00:30:09Z).
- Root cause of the L03 FAIL (walker): the child ran 00:12:54Z to 00:30:22Z, the walk judged L03 at 00:16Z. The notebook writes processing_status 'ready' on every progress flush (_update_session_ready, partial percent), and lifecyclePlan.sessionFinished counted 'ready' as finished, so L03 read 0 use cases mid-run.
- Fix: sessionFinished no longer treats 'ready' as terminal (100% or done/complete/finished/failed). Closing grep: `grep -rn "sessionFinished\|done|ready" app/scripts` shows the one definition and its two readers in lifecycle.mjs, no other site.
- Test: live_walk/test/lifecyclePlan.test.mjs (existing L03 test extended: ready at 12% is not finished, ready at 100% is). Before the fix: 23 pass 1 fail. After: 24 pass 0 fail. noCompanyNames 11 pass; cmp of the agent notebook ok; bundle script leaves no diff. Lines: src +1/-1, tests +3/-0.
- Not worked on: readiness/preview first-build generator classes (as in q1469).

Re-walk submitted with the fixed walker (commit 79d1e7b71) on the same App and build (rc.8, asset BWby2VSo): run 475367470718303 on my-aws, results in /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469r1_20261219T033839Z. Discovery takes about 18 min, so this session stops (REQ-1088).
D-33 cleanup still owed after the walk (not created by this session, owned by the q1469ns chain): App inspire-c98-q1469ns (SP 308d90a8), its walk folders, the _inspire session rows. This session created no App, job, schema or folder other than the walk folder above.
REQ-1469 FIXED scratch/c98_q1469r1 79d1e7b71 product fix 77bd37ab8 proven live in the child run (18 use cases); walker fix 79d1e7b71 fail-first/pass; live L03 re-walk pending
WAITING 475367470718303 my-aws read results.json and walk.log in /Workspace/Users/amr.ali@databricks.com/walks/q1469ns_base/q1469r1_20261219T033839Z; if L01-L03 pass, record PASS rows, list readiness and preview runs of App SP 308d90a8, then delete App inspire-c98-q1469ns and the walk folders per D-33 and write DONE
