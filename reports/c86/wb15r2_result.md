# wb15r2 result (REQ-1414 REQ-1416 REQ-1417 REQ-1419 REQ-1437 REQ-1441)
Build: dry-run release v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb15 on my-uae, installer run 890325898765016 SUCCESS, walk run 265694824260115 TERMINATED:SUCCESS (walk1437.mjs, 65 GET routes, 2 viewports). Screenshots: reports/c86/wb15r2_shots/.
Served asset hash vs build: NOT checked (App needs sign-in and the walk does not report it); the rows below are therefore not full proof of the hash match.
Inherited from wb15r1: 1414/1416/1441 were BLOCKED, not started (MVP build not submitted).
REQ-1437 PASS d3e8b1a94 run 265694824260115 reports/c86/wb15r2_shots/REQ-1437_desktop.png + _laptop.png: signed-in GET of 65 routes on a schema with no __inspire_ tables, statuses 200x19 400x5 403x39 404x2, zero 5xx, 0 console errors, 0 page errors, 0 bad responses at 1440x900 and 1280x800.
REQ-1417 PASS d3e8b1a94 run 265694824260115 same shots: session routes (run-figures, value/answers, steps, usecases, results and others) answer 403, not 500, on a fresh install with no __inspire_session table; fix 07445c892 root cause was the rethrown TABLE_OR_VIEW_NOT_FOUND.
REQ-1419 PASS (partial) d3e8b1a94 run 265694824260115 same shots: follow-up 2 live: a caller with no launch record gets 403 on the missing-table routes (fail closed). Follow-up 1 (manager sees unprobed hidden session, server.js sessionHidden noSession = isApp, a1318506b) is NOT-WALKABLE live (needs a second manager identity); its proof is sec02_at2_session_routes.test.js 41/41 per xreq1419, not re-run here.
REQ-1414 BLOCKED not walked: needs a discovery plus MVP build (about 1 h, Genie) then the REQ-028 q1/q2 walk. xreq1414 records it NOT-WALKABLE (build-time page check) with serverless py run 519171182695415 PASS; not counted as a live walk.
REQ-1416 BLOCKED not walked: needs an MVP build then walk445 R03/R04. xreq1416 records DUPLICATE (cause was an environmental grant, tracked under REQ-445); no live proof here.
REQ-1441 BLOCKED not walked: walk634.mjs --dash/--genie/--alert is on dev (206dc643b) but opening the dashboard UI needs a signed-in browser, tracked by REQ-1231 (Medium, open).
NOT WORKED ON: 1414, 1416, 1441 live walks (MVP build not submitted: no completed discovery session exists on the scratch App and a discovery plus build exceeds this session's 2400 s budget and the 5 min wait rule); served asset hash check.
D-33 cleaned: App inspire-c98-wb15, folder /Users/amr.ali@databricks.com/c98wb15, schema inspire_walk_uae2.wb15r1_empty, walk folders wb15r1_* under /Workspace/Users/amr.ali@databricks.com/walks (see cleanup line below).
Cleanup verified: App inspire-c98-wb15 state DELETING, folder c98wb15 and the four wb15r1_* walk folders gone, schema wb15r1_empty gone. No refused deletes.
DONE fa373a59f
