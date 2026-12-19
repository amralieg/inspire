# xreq1142 result (REQ-1142)
REQ-1142 PASS origin/dev 65749d6aa already satisfies the row: the 403 on POST /api/run/check was a walk fixture grant (persona lacked SELECT), not a backend defect. Code on dev: 6b2cc3647 (a read-plan refusal at the run check names the grants it needs, test c33Fail1ReviewLaunch.test.js) and 1a04601e9 (c98PersonScope403.test.js person-scope matrix). Live proof already recorded: c104w18r2 journey start walk on installed build v1.6.2-rc.9 of dev 17301a1fa, my-aws run 547406594655610, W08_review and W09_launch PASS at 1440x900 with the persona holding SELECT, 0 console errors, 0 4xx/5xx (reports/c86/c104w18r2_result.md, commit 9eb33491f). 1280x800 was not walked for that run (desktop only).
No code change: lines added 0 / removed 0 (src), 0 / 0 (tests). Nothing created on Databricks or GitHub, so no D-33 cleanup owed.
Not done: no new live walk on this branch (a new install would add no information for an unchanged tree).
DONE 36d4aa489
