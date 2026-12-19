# cr1200 result (REQ-1200)

REQ-1200 ALREADY-ON-DEV 0f84dce40 app/agent/tests/unit/grant_walk_identity_test.py: 5 passed on dev (origin/dev febd13410); with scripts/grant_walk_identity.py reverted to 0f84dce40^ the same file gives 3 failed, 2 passed (red before, green after). Ancestor of origin/dev confirmed.
REQ-1200 ON-DEV: root cause is the App source check lacking READ METADATA (ALL PRIVILEGES excludes it, backend/lib/implementNeeds.js IMPLEMENT_ABAC_READ_NEEDS and IMPLEMENT_NOT_IN_ALL_PRIVILEGES); the walk grant plan now carries USE CATALOG, USE SCHEMA, SELECT, READ METADATA, and test_app_privileges_match_the_backend_source_needs ties it to the backend list. Live walk PASS already recorded on dev (94f4c43a2, REQ-1200 and REQ-1201 PASS on installed build). No new live run (none needed).
No app code changed, so no notebook or frontend regeneration. noCompanyNames test 11 pass, 0 fail; notebook copies cmp-identical; bundle leaves no diff.
Not done: no serverless or GitHub CI run submitted (no code change).
DONE acf051609
