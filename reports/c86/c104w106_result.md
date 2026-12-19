# c104w106 (REQ-AUD-08, REQ-AUD-09, REQ-AUD-10)

Code decision (evidence, no code change needed; src +0/-0, tests +0/-0):
- REQ-AUD-08: NOT-CODE. Amr asked to be shown a deployed use-case App to run; recorded NOT-CODE in an earlier result (commit 50ae1d85a). Deliverable is the installed scratch App URL and a walk.
- REQ-AUD-09: duplicate of REQ-515 / REQ-800 (commit bdcb45bd8); the end-to-end journey is covered by the install, discover, MVP and uninstall walk.
- REQ-AUD-10: on origin/dev. Runtime tile self-fix: app/agent/agent/app_shell/server/shell_core.py self_fix (443b3ba7b, 3bb8a2b6f); failed run gets one AI fix attempt: app/agent/agent/inspire_lib.py _ai_fix_attempt (f0a83c442), tests v141_app_shell_test.py, pageFailure.test.mjs, w16_failure_drills_test.py.

Build: dry-run v1.6.2-rc.9 of origin/dev aa1381c5c (leak scan 0 hits), scratch App inspire-c98-c104w106 on my-gcp.
Fixture: schema amrali_wwi.c98_c104w106_src (customers 120, products 60, orders 200, events 150 rows).
Installer run 1048150632646541 submitted on my-gcp.

REQ-AUD-08 BLOCKED not yet walked: waiting on install run 1048150632646541
REQ-AUD-09 BLOCKED not yet walked: waiting on install run 1048150632646541
REQ-AUD-10 BLOCKED not yet walked: waiting on install run 1048150632646541

D-33 to clean at the end: App inspire-c98-c104w106, schema amrali_wwi.c98_c104w106_src, workspace folder c98c104w106.

WAITING 1048150632646541 my-gcp when the installer run is SUCCESS: confirm wizard skipped, open the App, start Discover on schema c98_c104w106_src, then walk the three rows at 1440x900 and 1280x800
