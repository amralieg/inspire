# c104w63 (REQ-663, REQ-664, REQ-665, REQ-666, REQ-667): Generate docs rows, live walk on my-gcp

Code status: all five rows are already on origin/dev (no code change needed): REQ-663 89c931f21, REQ-664 fb266d41a and e59909d50, REQ-665 6392ae465, REQ-666 e0dcebf71 and 3fb72638b, REQ-667 b5ea5f254 plus the agentPdf.js executive summary. Earlier ft12 result: ON-DEV for all five, no live walk.
Build: dry-run release v1.6.2-rc.9 of origin/dev a02fed1a7, leak scan 0 hits, nothing published, assets tar sha256 88df12999994.
Install: installer run 472433681487484 failed (App compute still STARTING after 5 min, platform delay, not a build fault); re-run 758492951439612 SUCCESS. Scratch App inspire-c98-c104w63 RUNNING at https://inspire-c98-c104w63-8259555029405006.gcp.databricksapps.com, catalog amrali_wwi (existing), workspace folder c98c104w63.
Walks submitted: setup-skip run 855224623479677, docs rows run 711373548131945 (walkc104w63.mjs, commit 049b94188), both my-gcp.
Created (D-33 cleanup owed): App inspire-c98-c104w63, installer runs above, workspace folder c98c104w63, walks folder walks/c104w63.

## c104w63r1 (continuation)
SETUP-SKIP PASS run 855224623479677 my-gcp: installed App v1.6.2-rc.9 skips the Setup Wizard at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx.
First docs walk 711373548131945 FAIL (walker defect, not product): it opened the read-only demo route, where bulk selection is off by design (showcase), so no row tick box existed (ERR screenshots show the demo Review page). Fix: walk a real finished run via --route; a probe walk (run 741504953256622) listed the App's sessions.
Re-run on real run 1797630837832686570 (8 use cases, finished, editable): run 428055049884896 my-gcp, results folder walks/c104w63/c104w63r1docs_20261218T230955Z.
Created (D-33 cleanup owed): App inspire-c98-c104w63, workspace folder c98c104w63, walks folder walks/c104w63, docs saved by the walk under the run's folder.

## c104w63r2 (continuation)
Walk 428055049884896 (my-gcp, App v1.6.2-rc.9, real run with 8 use cases) read: every row FAIL by the harness rule because POST /api/inspire/docs/save returned 403 three times per viewport (console 403 x3). Root cause (App log, not a product defect): the workspace refused the App's service principal on the test user's run output folder (PERMISSION_DENIED, no View on the live_walk folder). The product behaved as designed: the dialog showed "The App cannot write into this run's Documents folder." per file and kept Download available from memory. Fix of the environment: granted CAN_MANAGE on that folder (directory 3644987907334810) to the App's service principal (my-gcp).
REQ-666 PASS (file analysis, offline on files/Live_walk_catalog_2_selected.pdf, desktop and laptop copies byte-identical): PDF-1.4, 17 pages, 0 image objects, 0 Do operators, text and rect operators only, so every page is vector with no page images. Clean-console proof comes from the re-walk below.
REQ-667 PASS (file analysis, same PDF): the Executive Summary is page 3 of 17 (contents lists it on 3 and the next section on 4), one page holding the headline numbers, The opportunity, The story, What go/inspire did, Where to start, Next step and Risks.
REQ-663, REQ-664, REQ-665: first walk blocked by the 403 above (REQ-665 still downloaded all three files: pptx, pdf, xlsx; REQ-664 showed the in-dialog problem but no View button because nothing saved). Re-walk submitted after the grant.
Lines added/removed: no src or test change (src 0/0, tests 0/0).
Created (D-33 cleanup owed): App inspire-c98-c104w63, workspace folder c98c104w63, walks folder walks/c104w63, saved docs under the run's docs_ folder.

## c104w63r3 (continuation)
Walk 985458327700687 FAIL (walker submit defect, not product): both attempts died in 1 s at openContext with "Invalid URL, input inspire-c98-c104w63" because the earlier submit passed the App name to --app, and walklib reads WALK_APP as a URL. No page was opened, so no results.json or shots exist. Infrastructure-class resubmit with the App URL as --app, same profile (the App lives on my-gcp): run 245166371904392.
Lines added/removed: no src or test change (src 0/0, tests 0/0).
Created (D-33 cleanup owed): App inspire-c98-c104w63, workspace folder c98c104w63, walks folder walks/c104w63, saved docs under the run's docs_ folder.
(c104w63r3's WAITING line above is superseded by the continuation below.)

## c104w63r4 (continuation)
Walk 245166371904392 FAIL (walker defects, not product; no PASS row lost). Read from the exported results: ERR screenshots show the Review page where the two walked use cases already have docs (earlier walks saved them), so the bulk bar offers "Re-generate docs for 2"; the walker's case-sensitive /Generate docs/ matched nothing and click timed out 20 s at desktop and laptop (first file: app/scripts/live_walk/walkc104w63.mjs line 19). The earlier attempt's "bad=404 GET /api/workspace/export" and console=1 were the walk's own deliberate 404 mock for REQ-664 counted as a failure.
Fix (walker only): button name matched case-insensitively (/generate docs/i); the walk's own mocked 404 and its "Failed to load resource" console line are removed from the logs once the mock is lifted. Real 4xx/5xx and console errors still fail the row. Pre-push: noCompanyNames 11/11 pass, notebook cmp identical, bundle leaves no diff.
Lines added/removed: src 0/0, tests (walker) 6/2.
Created (D-33 cleanup owed): App inspire-c98-c104w63, workspace folder c98c104w63, walks folder walks/c104w63, saved docs under the run's docs_ folder.
Walk resubmitted with the fixed walker (commit b8625740a): run 17096881849393 my-gcp, same real run route.

## c104w63r5 (continuation)
Walk 17096881849393 my-gcp (App v1.6.2-rc.9, real finished run, commit b8625740a walker) all 10 rows PASS: 0 console errors, 0 page errors, 0 4xx/5xx, 0 failed requests at 1440x900 and 1280x800. Results exported from walks/c104w63/c104w63r4docs_20261219T010255Z (results.json, shots/, files/).
REQ-663 PASS: Style and color step of Generate documents shows 4 theme thumbnails plus a live preview on the right; REQ-663_desktop.png, REQ-663_laptop.png; run 17096881849393; code on dev 89c931f21.
REQ-664 PASS: save folder carries the user segment (/Workspace/Users/<user>/inspire_output/live_walk); on a mocked 404 read the in-dialog problem shows; REQ-664_desktop.png, REQ-664_laptop.png; code on dev fb266d41a, e59909d50.
REQ-665 PASS: Select all + Generate docs downloaded 3 files (pptx 207001 B, pdf 74332 B, xlsx 125985 B), each row shows Saved, View, Download; REQ-665_desktop.png, REQ-665_laptop.png; code on dev 6392ae465.
REQ-666 PASS: offline PDF analysis (earlier line above, 17 pages, 0 image objects) and clean console in this run; REQ-666_desktop.png, REQ-666_laptop.png.
REQ-667 PASS: offline PDF analysis (Executive Summary one page, page 3 of 17) and clean console in this run; REQ-667_desktop.png, REQ-667_laptop.png.
Lines added/removed this builder: src 0/0, tests 0/0.
D-33 cleanup done on my-gcp: deleted App inspire-c98-c104w63, workspace folder c98c104w63, walks folder walks/c104w63 (all runs' results); re-checked by list, none remain. No refused deletes. Installer runs and walk job runs are finished run records, nothing live.
DONE 9e34d22eb
