# wksec result (REQ-518, REQ-AUD-03, REQ-460)
Build: origin/dev e5168e3f0, release files built locally as v1.6.2-rc.9 (notebook assets re-pinned from the repo; no GitHub publish), served asset index-D7awpZvy.js.
App: scratch App inspire-c98-wksec on my-gcp, https://inspire-c98-wksec-8259555029405006.gcp.databricksapps.com, installed through the workspace installer (first run 359655651442661 FAILED: App compute took over 5 min to start; second run 728068471310512 SUCCESS). No job of the App service principal was running before the install.
INSTALL PASS: /api/defaults 200 agentVersion v1.6.2-rc.9 envSkipsSetupWizard true autoSetup true; served asset index-D7awpZvy.js equals the built frontend/dist index.
Fixture (neutral): schema c98_wksec_stage (orders, customers, products, payments, rls_regions with a row filter, cls_contacts with a column mask) readable by the walk principal; schema c98_wksec_locked.payroll with no grant to it.
New walkers: walk518.mjs, walk460.mjs (stop at the dialog, never confirm).
Created (D-33, delete before DONE): App inspire-c98-wksec; schemas amrali_cat.c98_wksec_stage, amrali_cat.c98_wksec_locked; workspace folders inspire-install-c98-wksec, walks_wksec.
REQ-518 BLOCKED not yet walked: install in progress
REQ-AUD-03 BLOCKED not yet walked: install in progress
REQ-460 BLOCKED not yet walked: install in progress

JOURNEY start submitted: run 731934975175677 (tables orders, customers, rls_regions, cls_contacts ticked; payroll in the locked schema must show no checkbox). Results folder /Workspace/Users/amr.ali@databricks.com/walks_wksec/wksec_20261218T040401Z

CONTINUATION wksecr1s: run 731934975175677 SUCCESS (session 1797566769750793438, discovery run 314391489456371 TERMINATED:SUCCESS on my-gcp; journey rows J01..M01 desktop clean apart from two W04/W06 POST /api/run/check net::ERR entries to re-read). App inspire-c98-wksec still RUNNING, asset index-D7awpZvy.js.
Walks submitted on my-gcp (rowwalk, both viewports 1440x900 and 1280x800):
- REQ-518 run 374738213052118, results /Workspace/Users/amr.ali@databricks.com/walks_wksec/wksecr1s_20261218T132145Z (args: locked amrali_cat.c98_wksec_locked.payroll, hidden-row "Region 1", masked-value "@example"; the mask returns *** even to the owner, so the real e-mail text is unknown: the masked-value check is weak, say so in the row).
- REQ-AUD-03 run 1036799965941776, results /Workspace/Users/amr.ali@databricks.com/walks_wksec/wksecr1s_20261218T132211Z (unreadable amrali_cat.c98_wksec_locked.payroll).
REQ-518 BLOCKED not yet read: walk run 374738213052118 live
REQ-AUD-03 BLOCKED not yet read: walk run 1036799965941776 live
REQ-460 BLOCKED not yet walked: needs walk460.mjs on the App after the two runs end
D-33 pending: delete App inspire-c98-wksec, schemas amrali_cat.c98_wksec_stage and amrali_cat.c98_wksec_locked, workspace folders inspire-install-c98-wksec and walks_wksec (the discovery run's own created assets too) after the rows are read.
WAITING 374738213052118,1036799965941776 my-gcp export both results folders (databricks workspace export-dir), write the REQ-518 and REQ-AUD-03 rows with shots per viewport, run walk460.mjs, then D-33 cleanup
