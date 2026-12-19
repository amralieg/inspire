f483 REQ-483 (High): case (a), already fixed on dev f8b593a78; proven by tests that run the code path.
Fix on dev: 1de768437 (appGrantees in app/backend/lib/inspireImplement.js, used by sourceAccess.js:321) drops the admins group and maps users to account users, so the Build page no longer asks grants nobody can give. Build is never disabled by app reads (frontend/test/ui/buildNeverBlocked.ui.test.mjs, 6 pass 0 fail).
Fail-first: app/backend/test/appReadsUser.test.js. With sourceAccess.js reverted to the pre-fix line: 12 pass / 1 fail. On dev: 13 pass / 0 fail.
Local run: appReadsUser + appReadsBlocking + appReadsByYou = 19 pass 0 fail; noCompanyNames 11 pass; agent notebook cmp identical; bundle-agent-notebook leaves no diff.
Closing grep: appAudience( has one non-test caller (sourceAccess.js:321), already wrapped in appGrantees; no other site.
Live evidence from earlier session q483ns (reports/c86/q483nsr7_result.md, build v1.6.2-rc.9-dry, fix content = 1de768437): B01-B05 PASS at 1440x900 and 1280x800, no "cannot read" text, 0 console errors. B06 FAIL at both viewports only because the E2E-01 walker expects Dashboard and Alert assets the default MVP never builds (decided test mvpChecks.test.mjs unchanged).
Not done in this session: no new live walk at both viewports on a current-dev build and no walks/walk_f483.mjs (the existing mvp.mjs/journey.mjs walkers cover the surface); no App was created, so no D-33 cleanup owed. The B06 walker expectation is open and is not a read error.
REQ-483 FIXED 1de768437 (on dev) test app/backend/test/appReadsUser.test.js
DONE fc974b77e
