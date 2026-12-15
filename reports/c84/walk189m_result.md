# walk189m: successor of walk189l (REQ-189, REQ-1088), my-gcp, App inspire-c80-walk634n, generated App UC003, no product code changed
REQ-189_V02_vibe_send BLOCKED not run: the UC003 v4 build (run 1000489004831623, "go/inspire - MVP - AI009UC003 Prioritize Regional Acquisition Gaps - v4") is still RUNNING (started 1797353277505 ms, about 20 min old at check; builds take 40+ min), so the rebuild button would stay disabled again. Checked with databricks jobs list-runs --active-only --profile my-gcp. Not a product FAIL.
REQ-189_V02_vibe_send_laptop NOT RUN (after desktop).
REQ-189_V03_shows NOT RUN (needs the rebuild with ZEBRAQ).
CLEANUP (D-33): created no App, job, Genie space, dashboard or alert. Shared Apps untouched.
NOT WORKED ON: V02 desktop and laptop, V03, other rows.
NOTE: brief names both scratch/c84_walk189m and scratch/c85_walk189m; this branch is scratch/c84_walk189m (brief line 1 and 10).
NEXT (after run 1000489004831623 is TERMINATED), from app/scripts/live_walk: python3 submit_walk.py --profile my-gcp --app https://inspire-c80-walk634n-8259555029405006.gcp.databricksapps.com --base /Workspace/Users/amr.ali@databricks.com/c84_walk189m walk189.mjs walk189vibe_desktop -- --phase vibe --session 1797298138018922157 --uc "Prioritize Regional Acquisition Gaps" --genapp https://inspire-live-walk-customer-4-8259555029405006.gcp.databricksapps.com --vibe "Add the word ZEBRAQ to the title of the App" --marker ZEBRAQ --queued --waitbtn 5 --noshow --vp desktop ; then after the rebuild ends --phase show --marker ZEBRAQ at 1440x900 and 1280x800, then V03.
WAITING 1000489004831623 UC003 v4 build must end, then re-run V02 desktop (command above)
