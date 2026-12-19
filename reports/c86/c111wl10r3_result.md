# c111wl10r2 result (REQ-564, REQ-566, REQ-580, REQ-585, REQ-595d, REQ-595e, REQ-593g, REQ-702, REQ-750)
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
