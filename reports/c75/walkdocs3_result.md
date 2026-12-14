R06 PASS C66-DOCS-EXPORT404 laptop+desktop+phone: predecessor run 211179483826862 (my-gcp, existing scratch App, build f55b171) finished TERMINATED SUCCESS; results.json 37 rows (desktop 17, laptop 10, phone 10) all PASS, 0 console errors, 0 4xx/5xx; docs/save 200, 7 downloads. Predecessor commit 2b80326eb.
R04a (predecessor) PASS C67-START-SYNC-ROUTES launch route desktop only (2b80326eb); laptop 1280x800 launch NOT re-run.
Install: own scratch App inspire-c76-walkdocs3 on my-gcp, build tag v1.6.2 from dev 82d019cfd (own installer folder, assets uploaded in parts), installer run SUCCESS, App RUNNING; walk SP granted CAN_USE and schema grants.
R04c BLOCKED C67-START-SYNC-ROUTES match/start desktop+laptop (runs 137781512808128, 761603766921744): POST answered 202 in 9 s with launch_id (state starting); no 4xx/5xx, 0 console errors. Walk script treats the 202 body as missing session_id: harness bug, 202 follow-up (launch_id) not polled. Not proven.
R04d BLOCKED runplans/launch+start desktop+laptop: 400 "All runs of one launch belong to one session." because walk sent two plans with different session ids: harness bug (use one session_id in both plans). runplans/start not reached.
R04e FAIL(harness) plan/start desktop run 630304928942004: 403 unreadable table amrali_cat.customer.customer for the App SP (App SP needs USE CATALOG/USE SCHEMA/SELECT on the source table; grant statements are in the 403 body). Not a product defect.
R04f BLOCKED demo-data/start desktop run 630304928942004: form locator click timeout (selector for "I don't have data" or submit not matched). Not proven.
R04g BLOCKED implement/submit: not run (needs a finished session and Build wizard selectors).
Not worked on: fixes to route_walk.mjs for the four items above (202 follow, one session id, App SP grant on source table, demo selectors), implement walk, laptop launch route.
Commit 7bfc78bcd holds route_walk.mjs before the 202/ref edits; the edits (ref string, 202 accepted) are in the working tree.
BLOCKED route_walk needs 4 harness fixes; R06 PASS
