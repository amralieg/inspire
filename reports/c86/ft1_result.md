# ft1 result (branch scratch/c98_ft1, base origin/dev e098fb28)
No source change was needed: every row is either already on dev or not code. No notebook/bundle regeneration.
REQ-781 ON-DEV df8f6460 (run currency recorded with launch), 06940ca2, 33020ef6, 5c7f0cc5 | test: frontend/test/currencySelect.test.mjs + frontend/test/ui/c36CurrencyPick.ui.test.mjs + frontend/test/ui/c47BulkCurrency.test.mjs + backend/test/startingSessions.test.js: 36 pass/0 fail (with accessRequest pair) and 15 pass/0 fail
REQ-783 ON-DEV 2f3f1415 (searchable picker, top 50 currencies) | test: frontend/test/currencySelect.test.mjs and frontend/test/ui/c36CurrencyPick.ui.test.mjs pass (counts above)
REQ-793 ON-DEV (code half) d3021208, 2d28ddd2, fe593441 (Classify and domain graph at 5,000 tables) | test: agent/tests/unit/a04_domain_graph_scale_test.py 7 pass/0 fail. STILL-OPEN (walk half): a live walk on a thousands-of-tables metastore is for the later walk builder (REQ-1454); first file: app/scripts/scope_walk.py
REQ-794 NOT-CODE: an ask to attack the whole ledger and give an ETA; it is a coordination and reporting ask, answered by the coordinator heartbeat, no code path
REQ-795 ON-DEV 5f349ffe, 9e9d0b5b, 605d4772 (Request access answers via the API, names the App by application id, Try again only re-checks) | test: backend/test/accessRequest.test.js + frontend/test/accessRequest.test.mjs: 36 pass/0 fail together with currencySelect
Setup note: deps installed with npm ci in app/frontend and app/backend; the local run needs them, otherwise frontend tests fail with ERR_MODULE_NOT_FOUND (esbuild, express). Created no Apps, jobs, alerts, dashboards or Genie spaces.
DONE 94f9a42e
