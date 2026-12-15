# walk800b result (REQ-800 goals phase G21, D-33, REQ-1088)
Setup: ./repo seeded, branch scratch/c84_walk800b from origin/dev a35464e58; my-gcp and my-adp auth OK. Shared App inspire-c82-walk527 serves b71a83a17 (older than a35464e58), so dev a35464e58 was installed through the workspace installer as App inspire-c84-walk800b on my-gcp (installer run 411840425529726 SUCCESS; /api/defaults envSkipsSetupWizard true, build.sha a35464e58, served bundle index-B89Kfxt_.js = frontendBuild.jsBundle).
Note: the c68 mvpwalk5 script and report are not on origin or on this host (the c68 Arclet was wiped), and no goals-phase script exists on dev. G21 is identified from the test comment "REQ-800 (c68 mvpwalk5 G21)" in app/backend/test/implementRoutes.test.js (Build MVP preflight route); the walk app/scripts/live_walk/walk800_goals.mjs times that route and the calls around it as the walk SP.
## Root cause (live timings, my-gcp, build a35464e58, runs 432418404421361, 82224236975605, 865739248119896)
- One SQL round on this warehouse 0.97 s (GET implement/history), one REST round 0.59 s (serving-endpoints), output-check 0.83 s.
- GET implement/preflight (Build MVP click) 3297 / 3304 / 3200 ms (cold, warm, warm), over the 3000 ms bar; the bar is unchanged. Earlier run 3536 / 3438 / 3403 ms.
- Why: the route chains its reads: [identity, features, warehouse] then [output check: SQL round, then the App identity read, then the warehouse permission read] then [source check: one more SQL round] then the App identity read AGAIN (builder label) then the capability reads. The App identity (scim Me) is read 3 times, one after another, and the capability check queues behind the source check, so the route is 2 SQL rounds + 4-5 REST rounds deep instead of 2 SQL rounds + 2-3 REST rounds.
## Fix (24 changed lines in one module, app/backend/implementRoutes.js)
- loadBuilderPrincipal is memoised per request (the output check, the warehouse check and the builder label share one read).
- The builder-label read and the capability check start with the first probes instead of after the source check.
- Closing grep: loadBuilderPrincipal callers (checkOutput, appWarehouseCheck, preflight builder label, one create-app route) all go through the same function; the only other scim Me reads are the token owner (identity) and personOf.
- Tests (backend/test/implementRoutes.test.js, next to the REQ-800 preflight tests): "preflight reads the App identity once per request" (4 reads before, 2 after, fails before) and "preflight with the capability check stays within four read rounds on a slow workspace" (2410 ms before, passes after under 1500 ms with 300 ms per call). implementRoutes.test.js 89 pass, 0 fail; noCompanyNames 9 pass; notebook cmp and bundle: no diff.
- Lines: src +20 -4 net 24 changed, tests +30.
## Rows
G21_1440 FAIL 1440x900 build a35464e58 App https://inspire-c84-walk800b-8259555029405006.gcp.databricksapps.com: opened #/review/<session> (screenshot reports/c84/walk800b_shots/G21_desktop.png, 0 console errors, 0 4xx/5xx), Build MVP preflight call 3297/3304/3200 ms vs 3000 ms bar, run 865739248119896
G21_1280 FAIL 1280x800 same build and App, screenshot G21_laptop.png, 0 console errors, 0 4xx/5xx; the preflight call is viewport independent, same timings, same run
G21_FIX UNPROVEN fix committed and unit-tested only; the live re-walk needs a release built from this branch installed on the App (not done in this budget); next step: build release from scratch/c84_walk800b, install on inspire-c84-walk800b, run walk800_goals.mjs, expect preflight under 3000 ms
## Not worked on
Other goals rows (G01-G20, G22+): the mvpwalk5 script is lost, only G21 was rebuilt. The MVP build itself, vibe, uninstall.
## Left behind (D-33, not yet deleted because the live re-walk of the fix still needs it)
App inspire-c84-walk800b (my-gcp), workspace folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c84-walk800b, results folders under /Workspace/Users/amr.ali@databricks.com/walks/w800b_*; no jobs, Genie spaces, dashboards or alerts created.
