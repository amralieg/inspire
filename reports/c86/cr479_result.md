REQ-479 ALREADY-ON-DEV 11e34dd62 (origin/dev 6e18ce464; earlier b93a05eed, 09f5438c6): app/backend/test/implementIdentity.test.js + app/backend/test/inspireImplement.test.js 137/137 pass (incl. "REQ-479: the person holds the grant right and the App service principal does not: Build grants with the person token, gives no permission message, and does not wait"); app/installer/test/test_fx69_manage_grants.py 2/2 pass; noCompanyNames 11/11 pass.
REQ-479 fail-first: with app/backend/lib/inspireImplement.js taken from 11e34dd62^ the recipient-dedupe test ("output access tells up front ... sharing warns per principal", REQ-479 line) fails; restored, it passes. Source tree clean after the check.
REQ-479 code path: installer grants Inspire SP MANAGE up front (app/installer/inspire_setup.py _grant_data_manage), Build grants with the person token when the App SP lacks the right (implementRoutes.js), shareWarnings names each recipient once (principalNames).
REQ-479 NOT-WALKED: no code change in this row; live walk not run (my-gcp only, Preview/Readiness/MVP steps on HARD STOP).
APP none (no code commit needed)
Created assets (D-33): none.
DONE_PLACEHOLDER
