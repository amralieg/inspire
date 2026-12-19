# cr1419 result (REQ-1419, Low follow-ups of fix1410)

REQ-1419 ALREADY-ON-DEV a1318506b (rev807: only the App's own read can say the session table is missing; a person's "not found" and any App 403/500 never mean no-session) with 404e8f3f6 and aec49d941. Dev tip at check: 43b998d47.
- Follow-up 1 (break before the person-token retry): server.js sessionHidden loop sets noSession only when the App token's read says the table is missing (`noSession = isApp`); every other App failure falls through to the person-token read, and a person's missing-table never sets no-session. Test: backend/test/sec02_at2_session_routes.test.js "an App read refused (403) and the person's read saying not found does not set no-session: stays 403" (both routes).
- Follow-up 2 (non-launcher gets 403 on a missing table): same file, "a missing __inspire_session table with another person's launch record stays 403" (both routes), plus c98PersonScope403.test.js.
- Test run (2 files, local, node --test): sec02_at2_session_routes.test.js + c98PersonScope403.test.js: tests 67, pass 67, fail 0.
- No code change, no new test needed (both follow-ups have a covering test on dev). NOT-WALKED (no UI or agent change). No App, job or alert created.
- Not worked: the grep REQ-1419 commit ab99ebbc1 is the unrelated installer App-limit fix.

DONE 43b998d47
