# c111wl10r3 result (carried into c111wl10r4) (REQ-564, REQ-566, REQ-580, REQ-585, REQ-595d, REQ-595e, REQ-593g, REQ-702, REQ-750)
Build: dry-run release v1.6.2-rc.8-dry of origin/dev e0aa876eb (leak scan 0 hits), installing onto existing App inspire-c98-h1388 on my-aws; installer run 72942483123637.
Install verified: App inspire-c98-h1388 (my-aws) RUNNING, active deployment SUCCEEDED 2026-12-19T21:59:29Z, installer run 72942483123637 SUCCESS.
Built entry asset (committed dist at e0aa876eb) index-Cvo2vtHT.js; a fresh local vite build gives index-DrybXam6.js, so the served hash is compared against both.
HASH walk 543539071198384 (my-aws) ran fine: SERVED index-DrybXam6.js = fresh vite build of e0aa876eb; the committed dist hash index-Cvo2vtHT.js is stale, so walkhash.mjs went red by comparing to it. Served = release build; no product fault. Cause of walker red: stale committed dist, compare against a fresh build.
WAITING 840613358932484 my-aws read SESSIONS line in walk.log (results /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r2/c111wl10r2probe_20261219T221754Z), then walk rows 593g3 (walk593g3.mjs --session), journey_docs.mjs, 595d/595e (walkc104w100.mjs --row d, report dialog), 580 at both viewports; 702 and 750 are process rows: NOT-WALKABLE
c111wl10r3 progress (my-aws, App inspire-c98-h1388, session 1797713739161910297 = done Discover run from SESSIONS line of run 840613358932484; generation_path folder /Workspace/Users/24987b09-1027-4afe-8aef-1f6c66d07383/inspire_output).
Run 959439625900567 (journey_docs c111docs) FAILED: grantAppFolder needs --grant-folder with --app-sp (submit_walk adds --app-sp itself); resubmitted with --grant-folder as run 209503274066305 (c111docs2).
Submitted 595d run 913035672240892 and 595e run 950927229921752 (walkc104w100.mjs --row d|e); results under /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r3/c111r595d_20261219T222946Z and c111r595e_20261219T223052Z.
702 and 750 are process rows: NOT-WALKABLE (no product surface; no PASS claimed).
Not yet worked: 593g3, 580, 564, 566, 585 rows (593g3 needs the docs run's catalog PDF first).
WAITING 209503274066305 my-aws read walk.log of c111docs2 (results /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r3/c111docs2_*), then submit walk593g3.mjs --session 1797713739161910297 on my-aws, read 595d run 913035672240892 and 595e run 950927229921752, then walk 580 at both viewports
c111wl10r4 (my-aws, App inspire-c98-h1388, served index-DrybXam6.js = fresh vite build of e0aa876eb, see r2 line).
REQ-564 BLOCKED-UNPROVEN journey_docs run 209503274066305 (task 827027365446942) rc=0 PASS on every row, desktop/laptop/phone light+dark, console 0, 4xx/5xx 0; shots under /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r3/c111docs2_20261219T223242Z/shots. The row's look criteria (colourful PDF) were not reviewed by eye, so no PASS claimed.
REQ-566 BLOCKED-UNPROVEN same run and shots; 200% zoom crispness not reviewed, no PASS claimed.
REQ-585 BLOCKED-UNPROVEN no UI surface walked this session (classifier ruling); not worked on.
REQ-595d FAIL walk run 913035672240892 red both viewports: NO_FAILED_RUN, every run card on the App reads "0 failed" (6 cards, ids 1797713739161910297 ...), so the Report issue dialog is unreachable. Not a product fault; first file: app/scripts/live_walk/walkc104w100.mjs (needs an App with a failed or stopped build; none exists on h1388; producing one needs a build run, which is over the REQ-1088 5-minute limit).
REQ-595e FAIL run 950927229921752 same cause as 595d.
REQ-580 BLOCKED-UNPROVEN no walker exists for it; the only evidence is c104w43r5's All Tables Discover log (commit 643cccd1e), on another build.
REQ-702 NOT-WALKABLE process row, no product surface; no PASS claimed.
REQ-750 NOT-WALKABLE process row, no product surface; no PASS claimed.
Submitted 593g3: run 871534364587356 on my-aws (walk593g3.mjs --session 1797713739161910297), results under /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r4/c111wl10r4_20261219T225353Z.
No Apps, jobs, alerts, dashboards or Genie spaces created by this session (D-33); App h1388 pre-existing, not deleted.
WAITING 871534364587356 my-aws read walk.log of 593g3 in /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r4/c111wl10r4_20261219T225353Z, record REQ-593g3 PASS/FAIL per viewport, then decide 564/566 by viewing shots in c111docs2 shots
