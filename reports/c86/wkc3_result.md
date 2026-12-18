# wkc3 result (REQ-1454, REQ-1458), my-gcp, origin/dev ac83b936b (agent v1.6.2)
Setup: app zip built from dev (package-for-workspace.sh), release folder from the cached v1.6.2 assets (release.py build + verify: 0 failures), staged through a scratch volume (run 446404653329921 SUCCESS), installed by the workspace installer notebook with local files as run 513303883390123. The App did not exist before the install, so no job of its service principal was running.
Created (D-33, to delete before DONE): App inspire-c98-wkc3; catalogs c98_wkc3_inst and c98_wkc3_data; workspace folder c98wkc3 (and c98wkc3-walks); any dbx_inspire_ai_* job the walk creates.
INSTALL PASS App https://inspire-c98-wkc3-8259555029405006.gcp.databricksapps.com RUNNING; install run 513303883390123 SUCCESS; /api/defaults 200 agentVersion v1.6.2 envSkipsSetupWizard=true (probe run 941492541099879); served asset index-BJZWoJS5.js equals the local dev build dist.
Fixture: c98_wkc3_data.fx.sales_orders (4000 rows: franchise, product, transaction_type, order_status, order_date, amount) and franchises; SELECT granted to the App SP and the walk identity.
Discovery: journey.mjs start phase (run 853203451248580, 1440x900) J01-W09 and M01 PASS, no console errors or 4xx/5xx; session 1797560531473897088, discovery job run 903172543115301 RUNNING.
Note: a 1-table fixture failed W03 by design (needs at least 2 readable tables, run 6598831726344).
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
WAITING 903172543115301 when TERMINATED SUCCESS: mvp.mjs --session 1797560531473897088 to build one MVP with Grouping ticked (transaction_type), then WAITING on the build job; then walk the rebuild vibe, chart+filter vibe, entity-matching actions and Genie date asks; then D-33 cleanup
