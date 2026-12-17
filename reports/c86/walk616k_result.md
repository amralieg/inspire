walk616k (REQ-616). App inspire-c94-walk616j on my-adp, build 662f97788 (v1.6.2), kept (only frontend diff to dev is one line in ResultsPage.jsx); wizard skipped.
R00 PASS App ACTIVE, Discover run 508887500182994 TERMINATED/SUCCESS.
R02-seed PASS desktop run 305326877873661: save profile via #/launch save dialog, POST /api/inspire/profiles 200, profile listed as radio card; 5 rows, 0 console errors, 0 4xx/5xx. Note: saving also starts a new Discover run (session 179747224092162082), not cancelled.
noeffect-desktop PASS run 538237253231247: 28 rows, 21 shots, 0 console errors, 0 4xx/5xx; ABOUT-* and CHANGE-* NOT-FOUND (controls absent on those routes).
noeffect-laptop PASS run 1041989262686803: same counts as desktop.
WIZ-NoProfile REFUTED both viewports: card already aria-checked=true, checked radios 1 -> 1; the NOOP-DEFECT was a script artifact (script now reports NOOP-ALREADY-SELECTED). No app issue.
archive-desktop PASS serial run 878446393715376, 3 rows, 3 shots, 0 errors, 200s.
archive-laptop PASS serial run 12574086794441, 3 rows, 3 shots, 0 errors, 200s.
archive-concurrent NOTE runs 933899731753792 and 174584641298059 gave 409 "This run is already archived." (harness race, concurrent walks on the same runs); a stale list can offer Archive on an archived plan.
own-desktop FAIL run 718820276507899: 46 rows, 25 PASS, 26 shots, 0 console errors, 0 4xx/5xx; O03_pick_profile FAIL (script picked first non-default card; evidence shows buttons Close,No profile,Walk profile K...), not triaged as app or script defect for lack of time.
own-laptop FAIL run 403255527600692: same as desktop (O03_pick_profile FAIL, 25 PASS of 46, 0 errors).
CLEANUP NOT DONE (time budget): App inspire-c94-walk616j, schema vibe_dryrun_smoke_v2.c94_walk616j_fx, install folder inspire-install-c94-walk616j, walk folders (probe616k, noeffect616k*, archive616k*, archS_*, seed1-5, seed616j, own616k*), Discover run from seed5. All still exist.
BLOCKED cleanup not done, own O03_pick_profile FAIL untriaged
