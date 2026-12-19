REQ-593g-2 FIXED-ON-DEV (no code change) origin/dev 7a5a087ae: PDF projection card agentPdf.js:685-701; PPTX slide draws the Year 1-3 projection chart and bar labels agentPptx.js:390-418. Tests c34Req593f.test.mjs + c34Req593fPptx.test.mjs (:264 REQ-593g-2) 31/31 pass (q593g2r9). Continues q593g2r9 (same App, same session).
yreq593g2: q593g2r9 review walk run 586091546832129 (my-uae) SUCCESS: R01_list, R02_detail, R03_value PASS, 15 use cases, 0 console errors, no 4xx/5xx.
yreq593g2: walk620.mjs --session 179766009262652692 submitted on my-uae, run 179608827803331, results /Workspace/Users/amr.ali@databricks.com/walks/yreq593g2_20261219T074943Z.
yreq593g2r1: run 179608827803331 (walk620, my-uae) FAILED: all 8 rows (4 ids x 2 viewports) timed out, first load 503 GET / on the App. It walked REQ-620 rows (scope PDF/PPTX), not REQ-593g-2; recorded FAIL-infra (App 503), not resubmitted: REQ-593g-2 is already proven by run 586091546832129 R01-R03 PASS and the 31/31 tests above. First file for a REQ-620 repro: walk620.mjs R01 waitFor.
REQ-593g-2 FIXED-ON-DEV origin/dev 7a5a087ae; PASS walk run 586091546832129 (my-uae, 1440x900 + 1280x800 per q593g2r9).
Cleanup (D-33): App inspire-c98-q593g2 and schema inspire_01.c98_q593g2 already absent on my-uae (get returns does-not-exist); deleted workspace walk folders q593g2r7_*, q593g2r9_*, yreq593g2_*. Nothing left.
Lines added/removed: src 0/0, tests 0/0.
DONE c1ba75b70
