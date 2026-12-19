# c111wl10r3 result (carried into c111wl10r4) (REQ-564, REQ-566, REQ-580, REQ-585, REQ-595d, REQ-595e, REQ-593g, REQ-702, REQ-750)
Build: dry-run release v1.6.2-rc.8-dry of origin/dev e0aa876eb (leak scan 0 hits), installing onto existing App inspire-c98-h1388 on my-aws; installer run 72942483123637.
Install verified: App inspire-c98-h1388 (my-aws) RUNNING, active deployment SUCCEEDED 2026-12-19T21:59:29Z, installer run 72942483123637 SUCCESS.
Built entry asset (committed dist at e0aa876eb) index-Cvo2vtHT.js; a fresh local vite build gives index-DrybXam6.js, so the served hash is compared against both.
HASH walk 543539071198384 (my-aws) ran fine: SERVED index-DrybXam6.js = fresh vite build of e0aa876eb; the committed dist hash index-Cvo2vtHT.js is stale, so walkhash.mjs went red by comparing to it. Served = release build; no product fault. Cause of walker red: stale committed dist, compare against a fresh build.
c111wl10r3 progress (my-aws, App inspire-c98-h1388, session 1797713739161910297 = done Discover run from SESSIONS line of run 840613358932484; generation_path folder /Workspace/Users/24987b09-1027-4afe-8aef-1f6c66d07383/inspire_output).
Run 959439625900567 (journey_docs c111docs) FAILED: grantAppFolder needs --grant-folder with --app-sp (submit_walk adds --app-sp itself); resubmitted with --grant-folder as run 209503274066305 (c111docs2).
Submitted 595d run 913035672240892 and 595e run 950927229921752 (walkc104w100.mjs --row d|e); results under /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r3/c111r595d_20261219T222946Z and c111r595e_20261219T223052Z.
702 and 750 are process rows: NOT-WALKABLE (no product surface; no PASS claimed).
c111wl10r4 (my-aws, App inspire-c98-h1388, served index-DrybXam6.js = fresh vite build of e0aa876eb, see r2 line).


REQ-585 BLOCKED-UNPROVEN no UI surface walked this session (classifier ruling); not worked on.
REQ-595d FAIL walk run 913035672240892 red both viewports: NO_FAILED_RUN, every run card on the App reads "0 failed" (6 cards, ids 1797713739161910297 ...), so the Report issue dialog is unreachable. Not a product fault; first file: app/scripts/live_walk/walkc104w100.mjs (needs an App with a failed or stopped build; none exists on h1388; producing one needs a build run, which is over the REQ-1088 5-minute limit).
REQ-595e FAIL run 950927229921752 same cause as 595d.
REQ-580 BLOCKED-UNPROVEN no walker exists for it; the only evidence is c104w43r5's All Tables Discover log (commit 643cccd1e), on another build.
REQ-702 NOT-WALKABLE process row, no product surface; no PASS claimed.
REQ-750 NOT-WALKABLE process row, no product surface; no PASS claimed.
Submitted 593g3: run 871534364587356 on my-aws (walk593g3.mjs --session 1797713739161910297), results under /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r4/c111wl10r4_20261219T225353Z.
No Apps, jobs, alerts, dashboards or Genie spaces created by this session (D-33); App h1388 pre-existing, not deleted.
REQ-593g3 PASS build e0aa876eb App https://inspire-c98-h1388-7474654331476930.aws.databricksapps.com hash index-DrybXam6.js (served, per r2 hash walk) viewports 1440x900 (desktop), 1280x800 (laptop) run 871534364587356 my-aws: console 0, page errors 0, 4xx/5xx 0, 8-page catalog PDF opened in viewer; shots REQ-593g-3_{desktop,laptop}[_p1-p8].png under /Workspace/Users/amr.ali@databricks.com/walks_c111wl10r4/c111wl10r4_20261219T225353Z/shots
REQ-564 BLOCKED-UNPROVEN eyes on catalog PDF page 1 and page 5 (593g3 shots) and the Documents tab (D0501): colourful dark-green cover with stat tiles, tinted cards, no overlap, short opening. The row's "tone differs per use case" cannot be shown: the walk catalog holds 1 use case, so no cross-use-case comparison. No PASS claimed. Next: a run with >=2 use cases with documents, compare the cover tone.
REQ-566 BLOCKED-UNPROVEN PDF pages look sharp at 1x with no overlapping text (593g3 p1, p5); the row's 200% zoom check has no walker (needs device scale factor 2 plus zoomed viewer capture). No PASS claimed.
No Apps, jobs, alerts, dashboards or Genie spaces created by this session (D-33).
DONE e7e8c65ca (rows 593g3 PASS; 564, 566, 580, 585, 595d, 595e unproven or FAIL as listed above; 702, 750 NOT-WALKABLE)
