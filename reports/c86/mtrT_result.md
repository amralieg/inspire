mtrT merge: origin/scratch/c98_mtrSr1 tip 0e9e693a1 (928b32dae is its ancestor; later commits are docs only) merged as 55db66b42, then 452682e23 reverted, dist rebuilt, reports/ dropped: 80ffe7d91
revert: app/frontend/src/components/results/UseCaseRow.jsx identical to origin/dev; req516ReviewRows.ui.test.mjs and c32ResBoxes.test.mjs identical to origin/dev (test 7 dropped, c32 untouched)
dist: deleted and rebuilt (npm ci, npm run build, 60 files in assets)
bundle-agent-notebook.mjs: empty diff PASS
notebook copies cmp-identical PASS, 5849377 B each (under 6000000)
ast.parse: 2 code cells (no % cells skipped issues), 0 bad PASS
noCompanyNames.test.js 11/11 PASS
c32ResBoxes.test.mjs 4/4 PASS
req516ReviewRows.ui.test.mjs 12/12 PASS (needed npm ci in app/backend)
reports/: only this file tracked on branch
DONE 80ffe7d91
