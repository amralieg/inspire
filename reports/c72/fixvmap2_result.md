# fixvmap2 result

REQ-812 REQ-530 REQ-657 FIXED (source, not browser-proven): ResultsBusiness.jsx renders executive summary, then figure tiles and MVP tiles, then ValueMap. Moved the single ValueMap line below the MVP tiles. Bubble radius, leader labels, axis ticks, run total line and execSummaryParas runTotal are untouched.
Lines: src +2 -5 (ResultsBusiness.jsx), tests 0. dist rebuilt by npm run build.
Closing grep: `grep -rn "<ValueMap" src` gives one site, ResultsBusiness.jsx:128, after the figures section.
Checks: noCompanyNames 9/9 pass; notebook cmp ok; npm run build ok.
resultsNav.ui.test.mjs and c66Wave812Labels.test.mjs BLOCKED on this host: Playwright chromium_headless_shell is not installed (browserType.launch: Executable doesn't exist). Not downloaded, since egress is restricted. The coordinator should run them on serverless CI.
DONE 740f6f48f
