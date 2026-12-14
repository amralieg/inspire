REQ-812-D1 FIXED (tip sized to its measured text, clamped inside the plot, flips below its point when no room above) commit d708fd2bd; local test test/ui/req812ValueMapTipTags.ui.test.mjs failed on origin/dev ("tip 360 is at least as wide as its text 497.8") and passes at 1440x900 and 1280x800
REQ-812-D2 FIXED (placeTags rings extend to the chart height, 24 spots per outer ring; no second placer) commit d708fd2bd; the same test failed on origin/dev with a 40-point cluster ("tag boxes intersect: ...") and passes at both viewports
REQ-812-REGRESSION PASS req511ValueMap.ui.test.mjs 4/4, c66Wave812Labels.test.mjs 6/6, noCompanyNames 9/9, notebook cmp ok, bundle-agent-notebook no diff, npm run build ok (dist committed)
R04_valuemap_1440x900 BLOCKED live re-walk on App inspire-w800-c74 (my-aws) not run: origin/scratch/c75_walkhigh2 does not exist, so walkhigh2 (w11) has not shown it is finished with that App; no installer run, no screenshots
R04_valuemap_1280x800 BLOCKED same reason
CI PASS-PENDING serverless CI submitted by coordinator: run 331286015941314 (my-gcp, label c75_fix812b, head b471823a4); result not yet read
WALKHIGH2 PASS-GATE walkhigh2 result ends DONE 2263c09f2: App inspire-w800-c74 is free to install on
INSTALL BLOCKED the release install tooling (app/agent/release/rc_install.py) needs the JSON file named by INSPIRE_RC_SETTINGS (profile, warehouse, catalog, protected_apps, scratch_app, work folder) and the walk service-principal secret scope; neither is on this Arclet (home was wiped). Not guessed.
R04_valuemap_1440x900 BLOCKED install not done, no live walk, no screenshots
R04_valuemap_1280x800 BLOCKED same
CI-FIX FIXED frontend_34of64 (run 331286015941314): tags touched on the runner's wider bold font (placeTags assumed 7.5 px/char; now 9.2 px/char + 6); reproduced locally with letter-spacing 1.2px (2 fail on old, pass on new); new test in c66Wave812Labels fails before (6 pass 1 fail) and passes after; req812 + req511 + c66 files green 12/12 and 7/7; commit 6693209a8
BLOCKED install and R04 walk still need the INSPIRE_RC_SETTINGS file and walk secrets; fix 6693209a8 on origin/scratch/c75_fix812b
