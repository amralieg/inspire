# opus800 result (REQ-800 R01-R03 + W09, REQ-608 R03)

## Root causes of the three earlier walks
- walkT3 (my-aws PASS, my-adp BLOCKED): harness and data. my-aws R01-R03 PASS but on build index-C2eAZrSE.js, older than dev, so not proof for dev. my-adp W09 403 on GET value/answers and empty Review: product, the 403 text blamed unreadable tables with an empty unreadable list (fixed as C74-VALUE-ANSWERS-403 in the fixputload commit, included here); the empty Review followed from the same refused session read for the walk identity.
- walkQ5 (R01 FAIL, R03 BLOCKED): product for R01: Review and Monitor auto-value (useAutoValue) wrote PUT value/answers on load for a non-owner, giving 403 and console errors (fixed as C74-REVIEW-PUT-ONLOAD, same commit: only mayEdit === true writes). R03 BLOCKED: data, the only unvalued session was owned by someone else, so saves were refused correctly.
- walk800b (WAITING): data and harness. Data: the new App's identity had no USE SCHEMA/SELECT on the walk schema ("go/inspire cannot read this yet", tables stuck Loading), so W03 Data failed. Harness: after W03 failed the start phase kept going, each later step waiting minutes, and the run stayed RUNNING 40 min (cancelled by me). Fixed: start phase now records rows after a failed step as BLOCKED (app/scripts/live_walk/journey.mjs). Also found here: workspace import --format AUTO of a new App zip over an old one kept the old file silently (first install run 922103153721425 refused the mixed release); --format RAW replaces it.

## Grants run by me (my-aws)
- USE SCHEMA, SELECT on the walk schema to the App identity of inspire-w800-c74 (Unity Catalog grants API, accepted). The walk identity already had USE SCHEMA, SELECT.

## Rows
- build: branch scratch/c74_opus800 (origin/dev 5f380d04e + fixputload fix 78455bf23), release v1.6.2-rc.8 App zip, installed on inspire-w800-c74 (my-aws, https://inspire-w800-c74-7474654331476930.aws.databricksapps.com) by installer run 569621884508588 SUCCESS (deploy 16:12Z)
- probe PASS run 894724145704279: served index-MWs2bP1k.js = build; /api/defaults 200, envSkipsSetupWizard true (setup wizard skipped)
- start walk 1 run 685006517474710 (1440x900): J01-W02 PASS; W03 FAIL harness (table tick intercepted by the sticky selection banner; fixed in journey.mjs de9a1e44d); W04-W09 BLOCKED by fail-fast
- start walk 2 run 69967011342750 (1440x900): J01-W03 PASS; W04 FAIL product: 403 GET /api/inspire/value/totals (one MVP summary table of another run not SELECT-able by the App), which opened a blocking Permission Required dialog, so W05 Next could not be clicked. FIXED commit ad377d236 (baselinesOf skips a refused summary table; test valueTotalsMeasured "one unreadable MVP summary table ..." fails before with 403, passes after). Closing grep: the only other UNION ALL read in the backend is the access probe, which must fail.
