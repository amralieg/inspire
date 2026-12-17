# wk8 result (origin/dev 148f51493, branch scratch/c98_wk8, my-gcp)
Build: v1.6.2 built from dev (app zip via package-for-workspace.sh, assets via the approved package proxy, release.py verify 0 failures), uploaded to a workspace folder, scratch App inspire-c98-wk8 installed through the workspace installer. First installer run 315021557138945 created the App but failed: App compute stayed STARTING for over 5 min (installer's own wait); compute is ACTIVE now and the installer was re-run (serverless run 492788529143614).
Fixtures: scratch catalogs c98_wk8_inst (install) and c98_wk8_data (schema fixture: customers, products, orders, order_items, payments, money columns DECIMAL); walk identity granted read on the data catalog.
REQ-821 BLOCKED needs a completed discovery run
REQ-823 BLOCKED needs a completed discovery run (generated PDF)
REQ-824 BLOCKED needs a completed discovery run (value charts)
WAITING 492788529143614 installer re-run; next: prove /api/defaults envSkipsSetupWizard, submit journey.mjs --phase start for the fixture tables, then after the run completes walk REQ-821/823/824 (journey_docs.mjs, value screens) at 1440x900 and 1280x800
