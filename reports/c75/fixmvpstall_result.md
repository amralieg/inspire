# C77-MVP-WIZARD-STALL (REQ-E2E-01): fixmvpstall

Root cause: the walk script, not the product.
- app/scripts/live_walk/mvp.mjs (walke2e5 version) lines 44, 51, 55 looked for a BUTTON named /Start Use Case MVP/ inside the dialog. In the product that text is only the dialog title: a `<p>` at app/frontend/src/pages/ImplementWizard.jsx:3690 and the dialog aria-label at :3685 (START_MVP_LABEL, app/frontend/src/lib/implementWizard.js:22). The last step's button is BUILD_IT_LABEL "All Good, Build it Now" (implementWizard.js:35, rendered at ImplementWizard.jsx:2535).
- So the walk clicked Next until the last step (no Next left), found no "Start Use Case MVP" button, and failed B02 "never reached Start Use Case MVP". B03 then timed out on the same missing button. Nothing was ever submitted, so B04 saw the row still "Build MVP" for 20 min. Consistent with the row evidence: no console errors, no 4xx/5xx. The product wizard was not shown to be broken by this run.
- Second walk bug: Next becomes "Back to Summary" (BACK_TO_SUMMARY, ImplementWizard.jsx:2521) when a step is revisited; /^Next/ did not match it. Also `isDisabled()` on a missing Next waited the 30 s default.

Fix (walk only, no product change):
- New app/scripts/live_walk/mvpWizard.mjs: stepToBuild(); labels imported from the product (implementWizard.js), so a label change cannot silently drift again. Matches Next or Back to Summary, goes on until "All Good, Build it Now" is on screen.
- mvp.mjs uses it for B02 and B03.
- Closing grep: `grep -rn "Start Use Case MVP" app/scripts/live_walk` leaves only the test and a comment.

Tests (local, 1 file): app/scripts/live_walk/test/walkmvpwizard.test.mjs, 3 cases. With the old locator: pass 1, fail 2. With the fix: pass 3, fail 0. Also noCompanyNames.test.js 9/9 pass; notebook cmp ok; bundle script leaves no diff. No frontend change, so no npm build. The existing Build MVP wizard tests (backend/test) cover the product; none cover the walk, hence the new walk test file. Re-walk (my-adp) still to be run by the coordinator to confirm B02 to B04.

Lines (src, tests): src +87 / -0 (mvpWizard.mjs 17 new; mvp.mjs 70, added to dev from the walke2e5 branch with the fix applied), tests +18 / -0 (walkmvpwizard.test.mjs).
Not worked on: re-walk on serverless, MVP laptop row, any other REQ.

DONE d68cdaf52
