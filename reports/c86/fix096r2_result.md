REQ-096 FIXED e57b7bba6 root cause: RunBoxes (app/frontend/src/components/RunMetrics.jsx) put the run state ("running") or "loading" in the value box context with a dash figure; in-progress and still-reading cards now show the Not calculated badge, the run-state badge stays on the card. Fail-first test: valueRunKinds.ui.test.mjs "REQ-096 an in-progress run card..." (fails before: no not-calculated badge on in-progress run 51; passes after); start.ui.test.mjs REQ-096 still passes; noCompanyNames 11/11; notebook cmp ok; bundle diff empty; dist rebuilt and committed.
D-1 OPEN: the finished-run-without-value case still reads "not calculated yet" (RunMetrics.jsx line 46) because the decided start.ui.test.mjs REQ-096 asserts that exact lowercase text; changing it alters an expected value, so it needs Amr's decision (amr-asks). Row text is "Not calculated".
REQ-096_desktop PASS 1440x900 walkrunvalue096.mjs run 653372745965876 (my-adp), build e57b7bba6 rc.6, App inspire-c98-fix096, clicked Get Started and expanded older runs; 1 run card, 1 value line ($231K), 0 console/page errors, no 4xx/5xx; shot REQ-096_desktop.png in workspace walks/fix096r2_20261218T114154Z
REQ-096_laptop PASS 1280x800 same run; same result; shot REQ-096_laptop.png
Served asset hash: App bundle frontend/dist/index.html references assets/index-D2IlyBSx.js, equal to the build's app/frontend/dist/index.html.
Coverage gap: the walk App held only one run card, with a value, so the live walk did not show an in-progress card; that case is proven by the fail-first valueRunKinds.ui.test.mjs test only.
D-33: deleted App inspire-c98-fix096 (state DELETING); no jobs, alerts, dashboards or Genie spaces were created.
D-1 OPEN: unchanged (see above).
DONE e57b7bba6
