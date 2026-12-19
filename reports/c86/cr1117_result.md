# cr1117 (REQ-1117)
REQ-1117 ALREADY-ON-DEV 0f84dce40 (same fix as duplicate row REQ-1116; merged as 603d20ceb): app/agent/tests/unit/grant_walk_identity_test.py 5 passed on origin/dev febd13410; on the commit before the fix (grant_walk_identity.py at 0f84dce40^) 2 REQ-1116 tests fail (no app_grant_plan, no APP_READ). Root cause was the walk App principal missing READ METADATA and USE CATALOG; app/scripts/grant_walk_identity.py APP_READ now grants USE CATALOG, USE SCHEMA, SELECT, READ METADATA. Not a code bug in the wizard. No new code needed, no new test needed.
APP none (no code commit)
Live walk: NOT-WALKED (covered by REQ-1116 row; no new App, job or asset created, nothing to clean up under D-33).
Not worked on: nothing else.
DONE PLACEHOLDER
