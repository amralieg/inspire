# walk800b result (REQ-800 goals phase G21, D-33, REQ-1088)
Setup: ./repo seeded, branch scratch/c84_walk800b from origin/dev a35464e58; my-gcp and my-adp auth OK. Shared App inspire-c82-walk527 serves b71a83a17 (older than a35464e58), so dev a35464e58 was installed through the workspace installer as App inspire-c84-walk800b on my-gcp (installer run 411840425529726 SUCCESS; /api/defaults envSkipsSetupWizard true, build.sha a35464e58, served bundle index-B89Kfxt_.js = frontendBuild.jsBundle).
Note: the c68 mvpwalk5 script and report are not on origin or on this host (the c68 Arclet was wiped), and no goals-phase script exists on dev. G21 is identified from the test comment "REQ-800 (c68 mvpwalk5 G21)" in app/backend/test/implementRoutes.test.js (Build MVP preflight route); the walk app/scripts/live_walk/walk800_goals.mjs times that route and the calls around it as the walk SP.
## Root cause (live timings, my-gcp, build a35464e58, runs 432418404421361, 82224236975605, 865739248119896)
- One SQL round on this warehouse 0.97 s (GET implement/history), one REST round 0.59 s (serving-endpoints), output-check 0.83 s.
- GET implement/preflight (Build MVP click) 3297 / 3304 / 3200 ms (cold, warm, warm), over the 3000 ms bar; the bar is unchanged. Earlier run 3536 / 3438 / 3403 ms.
- Why: the route chains its reads: [identity, features, warehouse] then [output check: SQL round, then the App identity read, then the warehouse permission read] then [source check: one more SQL round] then the App identity read AGAIN (builder label) then the capability reads. The App identity (scim Me) is read 3 times, one after another, and the capability check queues behind the source check, so the route is 2 SQL rounds + 4-5 REST rounds deep instead of 2 SQL rounds + 2-3 REST rounds.
## Fix (two commits, one module app/backend/implementRoutes.js, 28 changed lines)
- loadBuilderPrincipal is memoised per request (output check, warehouse check and builder label share one App identity read).
- The builder label read, the capability check and the whole-catalog scope read (buildScopeOf) start with the first probes instead of queueing after the use case read and the source check.
- Tests (backend/test/implementRoutes.test.js, beside the REQ-800 preflight tests): "reads the App identity once per request" (4 reads before, 2 after, fails before) and "capability check stays within four read rounds" (2410 ms before, 1206 ms after). The scope change has no unit pin (the fake workspace answers it with no latency); it is proven only by the live walk. implementRoutes.test.js 89 pass 0 fail; noCompanyNames 9 pass; notebook cmp and bundle no diff.
## Live results, preflight (Build MVP click) on my-gcp, same session and use case, walk SP
- build a35464e58 (dev): 3297 / 3304 / 3200 ms (runs 432418404421361 earlier 3536/3438/3403, 865739248119896)
- fix 1 (identity memo + early builder label and capability check, built from 5c3156812; build-info sha is null because the release was built from a git archive): 3822 / 3756 / 3412 ms, run 275523545175853: no gain, within noise (context 3566 vs 2396 ms in the run before shows the warehouse varied by 1 s between runs)
- fix 1 + 2 (scope read early, commit on this branch after 5c3156812): 3060 cold / 2825 / 2737 ms warm, run 476392505356684; implement/context 2799 ms
## Rows
G21_1440 FAIL 1440x900: Review #/review/<session> opened, Build MVP preflight 3060 ms cold (bar 3000 ms, unchanged), 2825 and 2737 ms warm; before the fix 3200-3536 ms; screenshot reports/c84/walk800b_shots/G21_desktop.png; 0 console errors, 0 4xx/5xx; App inspire-c84-walk800b (my-gcp, deleted), runs above
G21_1280 FAIL 1280x800: same call (viewport independent), same timings, screenshot G21_laptop.png, 0 console errors, 0 4xx/5xx
Remaining cause: one warehouse SQL round is 1.0-1.1 s and one REST round 0.6 s; the route now still queues [first probes] then [output SQL round, then source access SQL] then the result, about 3 rounds, so a cold first click sits at the bar. The next cut is the source access SQL (sourceAccess inside sourceCheckOf), which waits for the use case and history reads; the use case read is also what the output check needs. Not changed here (over 40 lines / second module).
## Not worked on
Other goals rows (the mvpwalk5 script is lost), the MVP build, vibe, uninstall.
## Cleanup (D-33), all done on my-gcp
Deleted: App inspire-c84-walk800b (apps get now errors), workspace folder inspire-install-c84-walk800b, results folders w800b_*. No jobs, Genie spaces, dashboards or alerts were created. Scratch folders under ~/c84/walk800b/it and repo kept locally; the shared Apps were not touched.
BLOCKED G21 still over 3000 ms on the first call (3060 ms cold, 2.7-2.8 s warm); fix pushed, next cut needs the source access SQL round
