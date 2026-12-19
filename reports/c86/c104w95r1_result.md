# c104w95 result (REQ-593f, REQ-593g, REQ-593g-2)

Code audit on origin/dev aa1381c5c (no code change needed so far; lines added/removed src 0/0, tests 0/0):
- REQ-593f: on dev. 44af56aff, 35c75be31; app/frontend/src/lib/docgen/agentPptx.js (Problem/Opportunity, Solution, Benefits, Value, disclaimer slide), agentPdf.js; tests c34Req593f.test.mjs, c34Req593fPptx.test.mjs.
- REQ-593g: on dev. 35c75be31, 6a74fe6bb, 0119eba25; agentPptx.js one slide per use case (UC id in title), agentPdf.js cardPage.
- REQ-593g-2: on dev. PDF projection agentPdf.js:685-701; PPTX projection on the slide agentPptx.js:390 (35c75be31), not only in notes.

Walk setup: dry-run build v1.6.2-rc.7 of aa1381c5c; fixture schema amrali_wwi.c98_c104w95_src (4 tables, my-gcp); install on scratch App inspire-c98-c104w95 submitted.

REQ-593f pending walk (install in progress)
REQ-593g pending walk (install in progress)
REQ-593g-2 pending walk (install in progress)
Install: installer run 1087574878460824 SUCCESS (my-gcp), App inspire-c98-c104w95 running at https://inspire-c98-c104w95-8259555029405006.gcp.databricksapps.com, build v1.6.2-rc.7 of aa1381c5c. Wizard-skipped proof comes from the journey start walk below.
Created for D-33 cleanup: App inspire-c98-c104w95, schema amrali_wwi.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks, walk job runs.
Continuation c104w95r1: journey start walk run 501869075709577 (my-gcp) FAILED at step W03_data on both task runs (J01, J02, W01, W02 passed). Root cause: the App service principal could not read amrali_wwi.c98_c104w95_src because amrali_wwi was also the install catalog, so the installer made no data-catalog grant (walker guard tablesGuard.mjs: 'not the install catalog'). Install configuration, not a product defect; no code change.
Resubmitted once: reinstall of the same build v1.6.2-rc.7 on the same scratch App with install catalog c98_inst1410g (existing, shared) and amrali_wwi left as a data catalog; installer run 860774757780784 (my-gcp). No GRANT run by me, no catalog created.
REQ-593f BLOCKED (walk not yet run; reinstall in progress)
REQ-593g BLOCKED (walk not yet run; reinstall in progress)
REQ-593g-2 BLOCKED (walk not yet run; reinstall in progress)
WAITING 860774757780784 my-gcp when the installer run succeeds, confirm App inspire-c98-c104w95 has SP read on amrali_wwi.c98_c104w95_src, resubmit the journey start walk (submit_walk.py --base /Workspace/..., journey.mjs c104w95r1 -- --phase start) once, record the wizard-skipped row and Discover session id, wait for Discover, then journey_docs.mjs --session <id> for REQ-593f/g/g-2 at 1440x900 and 1280x800, then D-33 cleanup (App inspire-c98-c104w95, schema amrali_wwi.c98_c104w95_src, workspace folders c98c104w95 and c98c104w95walks, walk runs)
