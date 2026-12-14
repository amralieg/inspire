# fixinfodoclist result (REQ-574)

Not fixed on dev: `overallDocsByFormat` (app/frontend/src/lib/artifactFiles.js) dropped every file whose name contains "infograph" and showed it in no row. An earlier fix sits unmerged on scratch/c77_fixinfo9 together with unrelated selection-checkbox work; this branch takes only the doc-list part.
Fix: files named `<id> <name>_infograph_<lang>.pdf` get their own "Infographics" row (only when some exist, newest first, not counted under PDF); no "make for all" button on that row (ResultsOverview.jsx). Other names containing infograph stay hidden as before.
Test: upg05OtherFiles.test.mjs new case; fails on dev ("must-fail before: the infograph was filtered out of every row"), passes now (3/3).
Closing grep: `grep -n infograph app/frontend/src/lib/artifactFiles.js` is the only filter site; the use case row lists by id in name and already included it.
Checks: noCompanyNames pass; inspire_lib copies cmp ok; bundle script no diff; dist rebuilt. Not run: serverless CI, walks.

C72-INFOGRAPHIC-NOT-IN-DOCLIST FIXED upg05OtherFiles.test.mjs infographic case red on dev, green on branch
DONE 68acde6be
