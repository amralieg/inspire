# wkacc result (REQ-420, REQ-422, REQ-456, REQ-593a, REQ-178)
Build: origin/dev e5168e3f0 (agent v1.6.2), release v1.6.2-rc.9 built with release.py (verify 0 failures); assets tar rebuilt through the internal package proxy with the earlier cache.
App: scratch App inspire-c98-wkacc on my-gcp, did not exist before (no job of its service principal running). Installer run 545643816035010 (serverless, data catalogs: two fixture catalogs).
Created (D-33, delete before DONE): App inspire-c98-wkacc; schemas amrali_cat.c98_wkacc_stage (volume rel), amrali_cat.c98_wkacc_inst, amrali_cat_02.c98_wkacc_fix (tables orders, customers, events); workspace folders inspire-install-c98-wkacc and c98-wkacc-walks; any job dbx_inspire_* the walk creates.
INSTALL PASS: run 545643816035010 SUCCESS; probe run 165436604696711: /api/defaults 200, agentVersion v1.6.2-rc.9, envSkipsSetupWizard true, served asset index-D7awpZvy.js equals frontend/dist index. App https://inspire-c98-wkacc-8259555029405006.gcp.databricksapps.com
EVIDENCE before 420 reinstall (SQL, my-gcp): App SP holds USE CATALOG, USE SCHEMA, SELECT on both fixture catalogs; on the install schema USE SCHEMA, SELECT, MODIFY, MANAGE, CREATE TABLE (REQ-456 grants half; Build-page half not walked).
REQ-420 BLOCKED not walked yet: waiting for the install run
REQ-422 BLOCKED not walked yet: waiting for the install run
REQ-456 BLOCKED not walked yet: waiting for the install run
REQ-593a BLOCKED not walked yet: waiting for the install run
REQ-178 BLOCKED not walked yet: waiting for the install run
Second install run 288902041111052 (data catalogs reduced to one, revoke Yes) submitted for REQ-420; then walk420.mjs at both viewports.
WAITING 288902041111052 when SUCCESS: SHOW GRANTS of the App SP on the dropped catalog, then walk420.mjs (--has amrali_cat_02 --lacks amrali_semunity), then journey start for 422/593a/178
