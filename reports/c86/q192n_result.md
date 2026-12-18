REQ-192 ON-DEV: the fix is already on origin/dev (86ad7a2fa). e80ada8d6 makes the "ranks nothing" check in app/agent/agent/app_shell/server/shell_core.py zero-state aware. Fail-first tests are p87_zero_exception_chart_test.py (e80ada8d6) and rc2_zero_chart_test.py (266a80226). Missing on dev: nothing in code; only a live as-is rebuild walk. Earlier results: q192 (DONE e5168e3f0) and q290 (DONE afa25caf1) reached the same conclusion.
REQ-192 PASS (tests) on dev 86ad7a2fa: 24 passed (pytest, app/agent/tests/unit, the two files above). Against pre-fix shell_core.py (e80ada8d6^) p87_zero_exception_chart_test.py gives 4 errors, so the tests fail before and pass after.
REQ-192 1440x900 NOT-WALKABLE no screenshot. The row is an as-is rebuild of an already published N01-U01 MVP (full discovery and build, hours). A fresh scratch App has no published MVP to rebuild, and REQ-1088 caps waits at 5 min. Evidence is the fail-first tests above. The ledger's "live as-is rerun pending" stays for a coordinator walk.
REQ-192 1280x800 NOT-WALKABLE same reason as 1440x900.
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No code change.
DONE 17239a649
