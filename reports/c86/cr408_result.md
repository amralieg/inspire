REQ-408 ALREADY-ON-DEV 8d2a3e097 app/backend/test/req408b_schema_grants.test.js: 3 of 3 pass on origin/dev febd13410; same test fails (10-of-12 case, 1 fail) on 8d2a3e097^ so it is fail-first. permissions.test.js + grantScope.test.js: 29 of 29 pass; noCompanyNames.test.js: 11 of 11 pass.
REQ-408 ON-DEV: RfA half: backend/lib/accessRequest.js widenToSchemas (more than half of a schema's tables -> one SCHEMA request; else table level).
REQ-408 SUPERSEDED (dialog half): Permission Required dialog stays one table-level line per table by decided SEC-01 W3 / REQ-518 (64d31b7a6); decided tests in permissions.test.js and agent/tests/test_sec02_at2_table_level.py pin it. Not changed (no decided test edited).
No app or agent code changed: no notebook regeneration, no UI build, not walked (NOT-WALKED), no App/job created, nothing to delete.
DONE_PLACEHOLDER
