REQ-420 ALREADY-ON-DEV e885ca4 (origin/dev tip checked). Fix commits on dev: a137490, 2ea4030, 0caf285 (merged by a1e3917).
REQ-420 ON-DEV: installer revoke of dropped catalogs (app/installer/test/test_read_catalogs.py, 30/30 OK; revoke class covers revoke-only-Inspire-grants, nothing revoked until confirmed, refused revoke not fatal, unconfirmed drop stays in record); Start lists catalogs from the SP's live grants and refuses a run on a dropped catalog (backend/test/spCatalogs.test.js + catalogList.test.js, 6/6 pass); saved draft/profile drops a catalog the App no longer lists with one notice (catalogList.js, LaunchPage.jsx:619; frontend/test/ui/installerCatalogs.ui.test.mjs, 5/5 pass). "Load all catalogs" is gone from frontend/src (grep empty).
No code change, no new test needed: every part of the row (grant revoke, SP-grant listing, dropped-draft pick, run refusal) already has a must-fail/must-keep test on dev.
NOT-WALKED: live revoke against a real workspace not run (no code change; open risk from ledger, revoke proven only via fake workspace, remains).
Cleanup: no Apps, jobs, alerts, dashboards or Genie spaces created.
Note: git clone was rate-limited; repo seeded by git fetch --depth=50 of dev.
DONE 0b117a1
