# fix189u: REQ-189 V03 rewalk, failure of run 831950240820371 explained
CAUSE (walk invocation plus infrastructure, no App or script defect): fix189t passed a guessed generated-App URL (customer-v7, does not exist, HTTP 503) so V01_before failed; V02_send then waited 300s for the rebuild button, which stays disabled while a build runs (a build was running on the session; screenshot shows MVP RUNNING 9m). Task INTERNAL_ERROR FAILED = the walk's own rc=1.
RESUBMIT: run 831361918677802 on my-gcp with the real v6 App and --queued, --waitbtn 4. Results /Workspace/Users/amr.ali@databricks.com/c88_fix189u/walk189u_vibe_20261215T215213Z
REQ-189_V01_before PASS v6 App loads, no console errors
REQ-189_V02_send FAIL rebuild button still disabled after 240s: a build was still running on the session, vibe stays queued under Changes waiting
REQ-189_V03_shows_desktop BLOCKED needs the QUOKKA rebuild to run (not started; no build run id)
REQ-189_V03_shows_laptop BLOCKED same; 1280x800 not run
NOT DONE: no fix needed in code, so no new test; V03 not proven. Time budget ran out waiting.
CLEANUP (D-33) NOT done, kept for the rewalk: Apps inspire-c80-walk634n, inspire-live-walk-customer-v6; workspace folders c87_fix189t_install, c87_fix189t, c88_fix189u. Created no job, alert, dashboard or Genie space.
NEXT: wait until the running build on the session ends (Build page shows no MVP RUNNING), rerun the same walk (--queued) once with --vp desktop then --vp laptop, then the show phase with --marker QUOKKA; then delete the items above.
BLOCKED the session's build was still running at the time budget; rewalk needs it to end
