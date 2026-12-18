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
WAITING 731934975175677 read results.json (meta.session), then walkaud03 and walk518 at both viewports, then REQ-460 if a shared-App MVP can be built, then D-33 cleanup
