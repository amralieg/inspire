# wkui result (REQ-546, REQ-618, REQ-823, REQ-824 live walks)
Build: origin/dev e5168e3f0, release v1.6.2-rc.9 built from it (frontend rebuilt, served asset index-D7awpZvy.js expected), shared assets tar sha256 258074546718...
Install: scratch App inspire-c98-wkui on my-gcp through the workspace installer, run 741974280567440 (App did not exist, so no job of its service principal was running). Install schema amrali_cat.c98_wkui_inst, fixture schema amrali_cat.c98_wkui_stage (orders 800 rows, customers 150 rows).
Walkers written (own files, test/walkwkui.test.mjs 3 pass): walkwkui546.mjs, walkwkui618.mjs, walkwkui824.mjs (new, none existed), walkwkui823.mjs (renders PDF page 1 with mupdf inside the walk job).
INSTALL PASS installer run 741974280567440 SUCCESS, probe run 952020007349426: App https://inspire-c98-wkui-8259555029405006.gcp.databricksapps.com serves index-D7awpZvy.js equal to the built dist; /api/defaults 200, agentVersion v1.6.2-rc.9, envSkipsSetupWizard true. Grants: App and walk SPs on amrali_cat.c98_wkui_stage.
Created (D-33, delete before DONE): App inspire-c98-wkui; schemas amrali_cat.c98_wkui_inst and amrali_cat.c98_wkui_stage; workspace folder c98wkui and the walks folder.
Not worked: Medium and below.
REQ-618 BLOCKED not yet walked: install running
REQ-823 BLOCKED not yet walked: install running
REQ-824 BLOCKED not yet walked: install running
JOURNEY PASS run 85922213788108: J01..W09, M01 all PASS; discovery session 1797565759268861947 (job run 161056697597607 SUCCESS).
REQ-546 BLOCKED 1440x900 and 1280x800 build e5168e3f0 App inspire-c98-wkui, walk run 381367107190852 (walkwkui546.mjs): Data step lists catalogs all 'Accessible', no data-catalog-partial control; ticking the catalog the App can read only in part and pressing Next moved straight to Classify with no permission dialog, so the merged-parents request box was never shown; the Next press also logged 403 POST /api/run/check (console error + 4xx). Not a PASS and not proven FAIL of the dialog itself: the App service principal holds a read the walk cannot remove, so no unreadable object exists to trigger it. Shots reports/c86/wkui_shots/REQ-546_<viewport>.png
WAITING 573464043704073 REQ-824 value charts walk and docs generation run 483569238943241; next: REQ-618 (needs a build with Report issue), REQ-823 (walkwkui823.mjs after docs)
