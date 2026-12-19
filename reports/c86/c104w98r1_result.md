# c104w98 result
Findings from dev (origin/dev aa1381c5c): REQ-594f on dev (ProjectionChart.jsx Y1-Y3 + CAPEX/OPEX strip; pin test c47pin_REQ-594f.test.mjs), REQ-594g on dev (6f8464dc5, 459c1fc8c), REQ-594i on dev (21fca53fa; VALUE_DISPLAY_CAP and CASE_CEILING gone, tests assert undefined). No source change needed; lines added/removed src 0/0, tests 0/0.
Build: dry-run release v1.6.2-rc.9 of origin/dev aa1381c5c (leak scan 0 hits), installer run 670434476681268 on my-gcp, scratch App inspire-c98-c104w98.
Fixture: schema amrali_wwi.c98_c104w98_src (customers, products, orders, events) created; Discover run not yet started.
Live walks: REQ-594f, REQ-594g, REQ-594i not yet walked (no PASS claimed).
D-33 cleanup pending: App inspire-c98-c104w98, schema amrali_wwi.c98_c104w98_src.
SETUP-SKIP PASS installed build v1.6.2-rc.9 (origin/dev aa1381c5c), App inspire-c98-c104w98 on my-gcp, walk run 236110283231093 at 1440x900 and 1280x800: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, assets index-BWby2VSo.js and index-BHxzpTyg.css, console 0, page 0, bad responses 0.
Discover start walk submitted (journey.mjs --phase start, tables customers, orders, products, events of c98_c104w98_src), run 324551531238504 on my-gcp; REQ-594f, REQ-594g, REQ-594i still not walked (no PASS claimed).
WAITING 324551531238504 my-gcp when SUCCESS: export /Workspace/Users/amr.ali@databricks.com/walks/c104w98r1_20261219T011300Z, read the session id from results.json, then when the Discover run is finished walk 594f/594g/594i at 1440x900 and 1280x800 and run D-33 cleanup (App inspire-c98-c104w98, schema amrali_wwi.c98_c104w98_src)
