REQ-1457 ON-DEV: fix 9e66a153d (cherry-pick of 271d370a6): plan and submit refuse an alert recipient who is not a workspace user before the build starts (alertRecipientsRefusal in app/backend/implementRoutes.js and lib/inspireImplement.js); 362988e65 routes the kept-recipient read through parseExactJson; ac83b936b updates the Alert-tick plan test (app/agent/tests/unit/v140_implement_test.py).
Test: app/backend/test/implementAlertRecipients.test.js on origin/dev 43b998d47: 2 tests, pass 2, fail 0 (must-fail case: non-workspace recipient refused; must-keep case: workspace-user recipients pass and wording matches the agent refusal).
Red before the fix: with implementRoutes.js and lib/inspireImplement.js from 9e66a153d^, same test file: 2 tests, pass 0, fail 2 (TypeError: I.alertRecipientsRefusal is not a function).
Also: node --test backend/test/noCompanyNames.test.js pass 11, fail 0.
Not run locally: app/agent/tests/unit/v140_implement_test.py (pytest not installed on this Arclet; Python suite belongs on serverless my-aws).
Live: NOT-WALKED here. Ledger already records refusal leg PASS at 1440x900 and 1280x800 (run 129557675809188, my-aws) and laptop walk PASS (w1457xsr5); the desktop must-keep leg stayed FAIL in the walker, not product. No code change, so no APP commit, no notebook or frontend rebuild. No App, job, alert, dashboard or Genie space created (D-33).
No app or agent commit was needed, so there is no code commit on this branch ahead of dev.
DONE dd77aeab7
