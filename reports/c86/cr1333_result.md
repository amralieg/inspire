REQ-1333 ALREADY-ON-DEV 8d2a3e097 (REQ-408b) and 40a5530ba (REQ-822): REQ-1333 is a relay row (fix408 BLOCKED), not a code defect; no commit on origin/dev febd13410 names it. The BROWSE-grant path and the REQ-408 schema-grant path are covered on dev.
- app/backend/test/req408b_schema_grants.test.js + app/backend/test/permissions.test.js: 21 tests, 21 pass, 0 fail (node --test).
- app/installer/test/test_c46_grant_readback_browse.py: 1 test, OK (BROWSE is read back from raw effective-permissions JSON, not reported missing).
- The only open part of fix408 (dialog half: schema-level lines in Permission Required) is superseded by decided SEC-01 W3 / REQ-518 (docs commit 7ffcced90 dropped the REQ-408 coarsening pins); changing it would alter decided test expected values, so it is not touched.
- No code changed: no notebook regeneration, no UI build, no live walk (NOT-WALKED). No Apps, jobs, alerts, dashboards or Genie spaces created.
DONE c7f3a7617
