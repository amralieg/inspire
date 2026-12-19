REQ-594i ALREADY-ON-DEV 21fca53fa app/frontend/test/r594_valueCap.test.mjs + app/backend/test/r594_plausibility.test.js: 7 pass, 0 fail on origin/dev fe8591650 (T-594-i-01..06 assert no $20M+ chip, VALUE_DISPLAY_CAP and CASE_CEILING undefined, 45M reads $45M)
Fail-first: tests were added in a0d267192 (acceptance tests before the fix), so they were red before 21fca53fa. No new test needed.
Closing grep: no VALUE_DISPLAY_CAP, CASE_CEILING or "20M+" left in app/frontend/src, app/backend/src or app/agent (only base64 noise in app_shell.b64).
Live walk: NOT-WALKED (not required for this row; no App, job or alert created, nothing to clean up).
No agent or UI change, so no notebook regeneration or frontend build.
DONE be7c88774
