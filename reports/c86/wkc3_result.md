# wkc3 result (REQ-1454, REQ-1458), my-gcp, origin/dev ac83b936b (agent v1.6.2)
Setup: app zip built from dev (package-for-workspace.sh), release folder from the cached v1.6.2 assets (release.py build + verify: 0 failures), staged through a scratch volume (run 446404653329921 SUCCESS), installed by the workspace installer notebook with local files as run 513303883390123. The App did not exist before the install, so no job of its service principal was running.
Created (D-33, to delete before DONE): App inspire-c98-wkc3; catalogs c98_wkc3_inst and c98_wkc3_data; workspace folder c98wkc3 (and c98wkc3-walks); any dbx_inspire_ai_* job the walk creates.
INSTALL PASS App https://inspire-c98-wkc3-8259555029405006.gcp.databricksapps.com RUNNING; install run 513303883390123 SUCCESS; /api/defaults 200 agentVersion v1.6.2 envSkipsSetupWizard=true (probe run 941492541099879); served asset index-BJZWoJS5.js equals the local dev build dist.
Fixture: c98_wkc3_data.fx.sales_orders (4000 rows: franchise, product, transaction_type, order_status, order_date, amount) and franchises; SELECT granted to the App SP and the walk identity.
Discovery: journey.mjs start phase (run 853203451248580, 1440x900) J01-W09 and M01 PASS, no console errors or 4xx/5xx; session 1797560531473897088, discovery job run 903172543115301 RUNNING.
Note: a 1-table fixture failed W03 by design (needs at least 2 readable tables, run 6598831726344).
Discovery job run 903172543115301 TERMINATED SUCCESS. First MVP wizard run failed only on setup: POST /api/inspire/implement/create-schema 403 because the walk identity (the person sign-in this route uses) had no CREATE SCHEMA on the scratch catalogs; granted ALL PRIVILEGES on the two scratch catalogs to account users, then the wizard passed.
MVP build started by walk run 495712660510910 (wkc3mvp.mjs, 1440x900) on use case 'Detect Duplicate Franchise Records' (entity matching): B01 B02 B03 PASS; B04-B06 FAIL only because the wait was capped at 1 min (REQ-1088). MVP build job run 979306989780725 RUNNING (App SP).
Scope note: that use case has no grouping, so it serves REQ-285 and REQ-288 (entity-matching actions, Unmerge). The grouping rows (REQ-199, 319, 329, 331) and chart/filter/Genie rows (REQ-214, 269, 330) need a forecast-style use case with Grouping chosen: the MVP wizard steps (How, Where) show no Grouping control, it is set in the run scope; not yet built.
REQ-199 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-200 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-214 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-269 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-285 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-288 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-319 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-329 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-330 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
REQ-331 BLOCKED not walked yet: install done, rows need discovery then MVP build (not yet built)
MVP build job run 979306989780725 TERMINATED SUCCESS (reported by the coordinator); the Open MVP URL is not read and REQ-285 and REQ-288 are not walked, because the time budget (3600s) ran out before this wake-up. No row has a PASS or FAIL.
BLOCKED time budget exhausted: next session runs mvp.mjs --no-start --session 1797560531473897088 --uc 'Detect Duplicate Franchise Records' for the Open MVP URL, walks REQ-285/288 at 1440x900 and 1280x800, builds a forecast-style use case with Grouping transaction_type for the other eight rows, then deletes the D-33 list (kept alive on purpose, nothing deleted yet)
