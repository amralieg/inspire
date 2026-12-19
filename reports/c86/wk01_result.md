# wk01 (REQ-067)
Branch scratch/c98_wk01 from origin/dev f45dcc13f (contains 4ca26f988, REQ-1481..1485, REQ-1419). Earlier builders' results read: kreq067r7 (PASS on a gcp App at rc.9 of an older base), q067c (NOT-WALKABLE for the Genie half: needs a published MVP App plus Genie space).
Build: dry-run v1.6.2-rc.9 from f45dcc13f, leak scan 0 hits; frontend bundles index-Cvo2vtHT.js, index-IjnZnic5.js. Wheels via internal proxy.
Install: installer run 710812136457317 on my-aws TERMINATED:SUCCESS onto EXISTING App inspire-c98-c104w09 (https://inspire-c98-c104w09-7474654331476930.aws.databricksapps.com); databricks apps get: app RUNNING, compute ACTIVE, deployment SUCCEEDED 2026-12-19T19:36:23Z, no App created or deleted.
Walk scripts committed ec01b3923 (walk067.mjs from kreq067r7, walk067disc.mjs): both viewports, records served assets, console errors, 4xx/5xx, API bodies.
Discovery walk submitted: run 929478067570912 (my-aws), results /Workspace/Shared/inspire-ai/c98wk01-walks/wk01disc_20261219T193857Z. Served hash = built hash NOT yet checked; REQ-067 NOT yet walked.
D-33: no Apps, jobs or schemas created by this session (walk run is a one-off job; results folder above and /Users/<me>/c98wk01 install folder to remove at close).
WAITING 929478067570912 my-aws read results.json (assets vs index-Cvo2vtHT.js, console, 4xx/5xx, session list), copy shots to reports/c86/shots/REQ-067_<viewport>.png, then walk067.mjs with a session id and write the REQ-067 line
