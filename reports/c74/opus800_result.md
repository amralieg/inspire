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
- R01_list BLOCKED 1440x900 run 659110972156555 and 1280x800 run 1105913061385873 on walkT3's session 1797257639595213338 (pre-totals-fix build): the session is not in this App's run list and GET /api/inspire/results answers "could not check that you can read every table of this scope" (unreadable list empty); it was launched through another App (fw2-aws). Needs a session launched on this App: fresh start walk below.
- install 2 PASS: build ad377d236 (totals fix) installed on inspire-w800-c74 by installer run 407106675673040 SUCCESS, deployment 16:42Z (frontend unchanged, served hash stays index-MWs2bP1k.js); fresh start walk run 4760582182866 submitted 16:42Z (1440x900, launches Discover as the walk user)
- start walk 3 run 4760582182866 (1440x900, build ad377d236): J01, J02, W01-W08 PASS (W04 Classify now 0 console errors, 0 4xx/5xx; W08 GET value/totals 200 = totals fix proven live), M01 Monitor PASS; Discover launched by the walk user: session 1797266725431393350, run 1118181798572667
- REQ-800 W09 PASS 1440x900 run 4760582182866: Start clicked, Monitor opened, GET /api/inspire/value/answers 200 for the launcher, 0 console errors, 0 4xx/5xx; shot shots/W09_launch_desktop_light.png in walks/o800_start3_20261214T164229Z

## Per REQ (RAG)
- REQ-800 W09 PASS 1440x900 (run 4760582182866, build ad377d236, GET value/answers 200 for the launcher). 1280x800 not walked for W09.
- REQ-800 R01_list WAITING 1118181798572667 (Discover of the walk user's session 1797266725431393350 still RUNNING at 16:50Z)
- REQ-800 R02_detail WAITING 1118181798572667
- REQ-800 R03_value WAITING 1118181798572667
- REQ-608 R03 WAITING 1118181798572667: the session is the walk user's own, and new. The App auto-values the launcher's rows on load (useAutoValue, mayEdit true), so the proof is the owner's PUT /api/inspire/value/answers 200 recorded per row (valueCalls in results.json) plus R03 Accept and save.
- C74-REVIEW-PUT-ONLOAD and C74-VALUE-ANSWERS-403 (fixputload, included): built and installed; walk start rows 0 4xx/5xx. Review rows not yet walked.
- New product fix (REQ-800 W04): commit ad377d236, value/totals no longer 403 on one unreadable MVP summary table; proven live by start walk 3 (W04 to W08 clean).

## Pending (background chain on this Arclet, not persisted)
- Builder processes closed at wrap-up (no review walk submitted yet). When run 1118181798572667 ends, the coordinator runs, once per vp (desktop, laptop): python3 app/scripts/live_walk/submit_walk.py --profile my-aws --app <App URL> --base <walks folder> journey.mjs o800_rev2_<vp> --phase review --session 1797266725431393350 --vp <vp>
- Read rows R01_list, R02_detail, R03_value: PASS only with 0 consoleErrors, 0 badResponses; REQ-608 R03 PASS when the row's valueCalls show PUT /api/inspire/value/answers 200.

## Not worked on
- my-uae, my-adp, my-gcp walks; dark theme; full CI (coordinator); W09 at 1280x800; the 4xx-free home page for a walk user on other Apps' sessions.
- Skipped steps: none destructive; no messages to other people.

- git ls-remote origin scratch/c74_opus800 before this commit: 6b08b24fe53adb14d5b6f943ee0f6dcf40b779ed (fix ad377d236 and harness de9a1e44d are on it)

WAITING 1118181798572667
