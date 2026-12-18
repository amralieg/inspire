# c104w08 result (REQ-199, REQ-336, REQ-0821, REQ-1225, REQ-1229)

Build: dry-run release v1.6.2-rc.8-dry of origin/dev (HEAD c0272a693), built on inspire-w11 via ~/inspire_kit, leak scan 0 hits, nothing published.
Install: profile my-gcp, catalog amrali_wwi (existing; none created), scratch App inspire-c98-c104w08, installer run 739985042260307 FAILED (App compute still STARTING after the installer's 5 min wait: RuntimeError, compute ACTIVE minutes later); re-ran once: installer run 142660671651795.
Prior evidence (scout summary of earlier builder reports): all five rows were closed by unit/UI tests only, none walked live; REQ-336 appears in none of them.

REQ-199 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-336 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-0821 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-1225 BLOCKED not yet walked: waiting on installer run 142660671651795
REQ-1229 BLOCKED not yet walked: waiting on installer run 142660671651795

Created for D-33 cleanup: App inspire-c98-c104w08 (scratch), workspace folder c98c104w08, schema/objects the installer creates in amrali_wwi.


c104w08r1 note: the coordinator reported run 739985042260307 (first installer attempt, FAILED: App compute still STARTING after the installer's 5 min wait, already recorded above). The re-run 142660671651795 is the live one and was RUNNING at this check; no resubmit needed.

c104w08r2: installer run 142660671651795 TERMINATED SUCCESS on my-gcp; App inspire-c98-c104w08 RUNNING at https://inspire-c98-c104w08-8259555029405006.gcp.databricksapps.com (build c0272a693, v1.6.2-rc.8-dry). No active run belongs to the App's service principal (checked with jobs list-runs --active-only).
Fixtures: schema c98_wk8_data.c98_c104w08r2_fx (5 tables, created by me), granted to the App SP and account users. Added to D-33 cleanup.
Submitted walks (workspace folder /Workspace/Users/amr.ali@databricks.com/c98-c104w08r2-walks): setup-skip walkSetupSkipped run 543227808825566; journey --phase start --ttfuc run 612561143584179 (starts a discovery run for REQ-0821, REQ-1225, REQ-199, REQ-1229).

WAITING 543227808825566,612561143584179 my-gcp when both end: fetch results (databricks workspace export-dir), record the setup-skip PASS/FAIL, take the session id from the journey, then walk REQ-0821 (TTFUC), REQ-199, REQ-1225 (walk812.mjs --session), REQ-1229 (Build MVP, mvp.mjs) at 1440x900 and 1280x800 and REQ-336 (leak gate on the installed build), then D-33 cleanup (App, schema c98_wk8_data.c98_c104w08r2_fx, workspace folders, installer objects in amrali_wwi)
