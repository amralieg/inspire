# c111wl5r2 result (continues c111wl5r1) (REQ-381, REQ-393, REQ-398, REQ-622, REQ-623, REQ-624, REQ-625, REQ-614, REQ-615, REQ-302)
Build: dry-run release v1.6.2-rc.9 of origin/dev ce44a11c6 (leak scan 0 hits), installed onto the existing App inspire-c98-c104w27 on my-aws; installer run 917417166131730.
Setup read: prior results found on origin scratch branches (REQ-393 FAIL a0wm1br1 walk393 run 30052311006343: Inspire landing top bar link "Agent"; REQ-398 and REQ-302 BLOCKED: need a built MVP App; REQ-623 and REQ-615 PASS c104w55r5 on my-gcp).
Rule in force: never create an App, never target inspire-c98-mvp-*, so no new MVP App is built by this session.
Install check: App inspire-c98-c104w27 on my-aws RUNNING, deployment 01f1fbf6129b17cead9106d538d9d1e1 SUCCEEDED (traffic switched 2026-12-19T21:51Z), installer run 917417166131730 SUCCESS. Served asset hash vs build hash: to be read from the walk393 SERVED_ASSETS line.
Walks submitted on my-aws (serverless): REQ-393 walk393 run 711988898387428; REQ-623 walkc104w55x run 721838914318227; smoke run 248704772049246 (1440x900 and 1280x800 console and 4xx/5xx check). Results are in the c111wl5r1 folder under the submitter's workspace walks base.
Not yet walked: REQ-381 REQ-398 REQ-622 REQ-624 REQ-625 REQ-614 REQ-615 REQ-302 (no new MVP App may be created; REQ-398 and REQ-302 need an MVP App).
Run states read by c111wl5r2: smoke 248704772049246 SUCCESS, walkc104w55x 721838914318227 SUCCESS, walk393 711988898387428 FAILED (product assertion, not infrastructure; no resubmit).
Served hash vs build: App inspire-c98-c104w27 on my-aws RUNNING, deployment 01f1fbf6129b17cead9106d538d9d1e1; SERVED_ASSETS index-DrybXam6.js,index-BHxzpTyg.css and the deployed bundle_20261219_214758/frontend/dist/assets lists index-DrybXam6.js and index-BHxzpTyg.css: served = bundle. A local rebuild of ce44a11c6 was not comparable (npm build errored).
REQ-393 FAIL walk393 run 711988898387428 (task 548840840950772) 1440x900 and 1280x800: 'a menu entry mentions Agent: Agent' (NAV_WORDS has Agent); DEEPLINK #/home/agent -> #/home PASS; first file app/frontend/src/pages/LandingPage.jsx:93 LANDING_SECTIONS includes 'Agent' (section anchor 'Meet the Agent' of the product landing, line 808). The Amr decision (REQ-392 option A) is about the built App's Agent page; the Inspire landing anchor is a product-marketing section, so walk393 regex /\bagent\b/ over-matches that surface. D-1 (recommended, not applied): scope walk393 to built-App nav or rename the anchor; no product or test change made.
REQ-623 PASS walkc104w55x run 721838914318227 on my-aws, 1440x900 and 1280x800: formulas 4, console 0, no bad responses, served hash as above; the walker saves no screenshots (none attached).
REQ-615 PASS serverless walks ran on my-aws (runs 721838914318227, 248704772049246, 711988898387428), earlier PASS c104w55r5 on my-gcp.
REQ-381 NOT-WALKABLE decision row (deadline condition); tag v1.5.4-rc.1 exists on the remote (5023844ca72b), earlier check on scratch/c98_c104w33c1r3; not re-walked.
REQ-614 NOT-WALKABLE release build tooling (no UI surface); no proof run in this session.
REQ-398 BLOCKED needs a built MVP App (record panel and Mark done toast); rule: never create an App, never target inspire-c98-mvp-*.
REQ-302 BLOCKED needs a built MVP App (record side panel title); same rule.
REQ-622 BLOCKED not walked: no walker exists for the Excel export (header style, freeze panes, autofilter); closest is walkdocsexport404.mjs which needs a saved-documents Discover session id (--session) not available on my-aws; unit test 689dd6e2a covers the sheet. First file: app/frontend/src/lib/docgen/xlsxDoc.js.
REQ-624 BLOCKED not walked: no walker for branding in PDF, PPTX, Excel and infographic; same missing Discover session id.
REQ-625 BLOCKED not walked: no walker for the infographic story; same missing Discover session id.
D-33 cleanup: this session created no App, job, alert, dashboard or Genie space.
BLOCKED REQ-622, REQ-624, REQ-625 need a Discover session with saved documents plus a new export walker, and REQ-398 and REQ-302 need an MVP App that rules forbid creating; REQ-393 recorded FAIL with D-1 pending
