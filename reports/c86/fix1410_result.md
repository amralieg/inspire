REQ-1410 PASS (local) root cause app/backend/server.js sessionHidden scope read rethrew TABLE_OR_VIEW_NOT_FOUND of __inspire_session (shared by every refuseHiddenSession route, incl. run-figures and value/answers); now a missing table is no scope; other errors still throw (500). Only site: grep "FROM .*__inspire_session.* WHERE session_id = " in server.js finds this one throwing read; the other __inspire_session reads already use readValueRows/isMissingTableError. Code commit 07445c892.
Tests: sec02_at2_session_routes.test.js extended with 4 cases (200 on missing table fails before / passes after; other error stays 500). 33/33 pass; noCompanyNames 9/9; notebook cmp ok; bundle leaves no diff. No live walk (coordinator runs CI and walk).
Lines: src +4 -1, tests +27 -2. Created assets: none.
Note: frontend/node_modules is a local symlink to a sibling's install (npm registry unreachable); untracked.
DONE c95a44b56
