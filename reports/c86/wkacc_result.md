# wkacc result (REQ-420, REQ-422, REQ-456, REQ-593a, REQ-178)
Build: origin/dev e5168e3f0 (agent v1.6.2), release v1.6.2-rc.9 built with release.py (verify 0 failures); assets tar rebuilt through the internal package proxy with the earlier cache.
App: scratch App inspire-c98-wkacc on my-gcp, did not exist before (no job of its service principal running). Installer run 545643816035010 (serverless, data catalogs: two fixture catalogs).
Created (D-33, delete before DONE): App inspire-c98-wkacc; schemas amrali_cat.c98_wkacc_stage (volume rel), amrali_cat.c98_wkacc_inst, amrali_cat_02.c98_wkacc_fix (tables orders, customers, events); workspace folders inspire-install-c98-wkacc and c98-wkacc-walks; any job dbx_inspire_* the walk creates.
REQ-420 BLOCKED not walked yet: waiting for the install run
REQ-422 BLOCKED not walked yet: waiting for the install run
REQ-456 BLOCKED not walked yet: waiting for the install run
REQ-593a BLOCKED not walked yet: waiting for the install run
REQ-178 BLOCKED not walked yet: waiting for the install run
WAITING 545643816035010 when TERMINATED SUCCESS: probe /api/defaults and asset hash, then walk the five rows
