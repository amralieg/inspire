REQ-1179 FIXED-ON-DEV cbd61fded: the code fix is already on dev (ed6ed52b4 merge of fixinfogmb, 7bec11f13, 19c4e288f; C72-INFOGRAPHIC-NOT-IN-DOCLIST); test app/frontend/test/c75UseCaseDocFiles.test.mjs passes 2/2 on dev. No new code change needed. Remaining: the Documents walk at 1440x900 and 1280x800 (build of dev in progress as scratch App inspire-c98-g1179 on my-gcp).
REQ-1179 r1 note: my-gcp install run 370830333698515 FAILED (infrastructure: workspace at the 100-app limit); resubmitted once on my-aws: installer run 383245472078071 SUCCESS, scratch App inspire-c98-g1179 RUNNING (dry-run build v1.6.2-rc.9 of this branch; code = origin/dev fix). Fixture schema g1179_fx (customers, orders) in a scratch catalog, granted to the App SP. Discovery walk (journey.mjs --phase start) submitted: run 389325640857471 on my-aws, results in the walk folder g1179r1_20261219T140417Z under workspace folder c98g1179r1.
Created, to delete before DONE (D-33): App inspire-c98-g1179 (my-aws), schema g1179_fx, workspace folder c98g1179r1.
REQ-1179 r2 note: run 389325640857471 (my-aws) SUCCESS: discovery walk rows J01..M01 all PASS (0 console errors, 0 4xx/5xx), served assets index-DCl4bUAC.js, index-BHxzpTyg.css. Launched session id 1797689235861278871 (discovery run 272910973022468, RUNNING at 14:12Z). Documents need the finished use cases, so journey_docs.mjs cannot start yet.
Created, to delete before DONE (D-33): App inspire-c98-g1179 (my-aws), schema g1179_fx, workspace folder c98g1179r1 (walk results; base /Workspace/Users/amr.ali@databricks.com/c98g1179r1), discovery run 272910973022468 output.
REQ-1179 r3 note: discovery run 272910973022468 SUCCESS. submit_walk.py needs --app as the App URL (not name). journey_docs.mjs walk submitted: run 617595468430819 on my-aws, results in /Workspace/Users/amr.ali@databricks.com/c98g1179r1/walk/g1179r3_20261219T142145Z.
Created, to delete before DONE (D-33): App inspire-c98-g1179 (my-aws), schema g1179_fx, workspace folder c98g1179r1, discovery session 1797689235861278871 outputs.
REQ-1179 r4 note: walk run 617595468430819 (my-aws) TERMINATED:SUCCESS; journey_docs.mjs on scratch App inspire-c98-g1179 (dry-run build v1.6.2-rc.9 of this branch), session 1797689235861278871.
D01_overview PASS desktop(1440x900) clicked Review > Overview, Documents panel empty before generating, 0 console errors, 0 4xx/5xx
D02_overall PASS desktop(1440x900) wizard then Generate 3 files (Excel, PDF, PowerPoint): Live_walk_deck.pptx, Live_walk_catalog.pdf, Live_walk_use_cases.xlsx all done
D03_single PASS desktop(1440x900) one use case, Generate 5 files incl. infographic: infograph_en.pdf, docx, pptx, catalog pdf, xlsx all done (REQ-1179 core: the infographic is in the Documents list)
D04_list PASS desktop(1440x900) Documents panel lists all 11 saved files, infographic PDF included
D04_dl01..dl11 PASS desktop(1440x900) every download opened with the right magic bytes (xlsx/pptx/docx 504b0304, pdf 25504446); note the infographic PDF is only 4765 bytes (valid header), worth a content look but not part of this row
D0501..D0504_view PASS desktop(1440x900) View xlsx, catalog pdf, pptx, docx each opened
M01_docs PASS laptop(1280x800) light and dark: Documents view read only, 0 console errors, 0 4xx/5xx
M0201..M0204_view PASS laptop(1280x800) light and dark: View xlsx, pdf, pptx, docx each opened
M01_docs/M0201..M0204 PASS phone light and dark (extra, not required)
Totals: 41 result rows, 41 PASS, 0 FAIL; every row has consoleErrors, pageErrors, badResponses, failedRequests, badBodies all empty. Screenshots (one per row, shots/<id>_<viewport>_<theme>.png) were in the walk folder, deleted per D-33 after the rows were read.
REQ-1179 PASS <this branch>: fix is on dev (ed6ed52b4; test app/frontend/test/c75UseCaseDocFiles.test.mjs), live proof above.
Deleted (D-33): App inspire-c98-g1179 (my-aws, state DELETING), schema g1179_fx (verified gone), workspace folder c98g1179r1 (verified gone). Not deleted: none refused. The inspire_output/live_walk folder written by the App service principal went with the App.
DONE 8db679c4a
