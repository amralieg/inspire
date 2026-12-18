# c104w37r1sr1 result (REQ-466, REQ-467, REQ-477, REQ-491, REQ-498)
Continues c104w37r1s (branch scratch/c98_c104w37r1s). Build: dry-run release v1.6.2-rc.9-dry of origin/dev d136a950c.
Scratch App: inspire-c98-c104w37 on my-adp, https://inspire-c98-c104w37-7405617889454112.12.azure.databricksapps.com
SETUP-SKIP PASS serverless probe run 44757166503546 (my-adp): /api/defaults envSkipsSetupWizard=true, route lands on /#/home, agentVersion v1.6.2-rc.9.
ASSET-HASH PASS served index-BWby2VSo.js is present in the built release dist (c104w37 work v1.6.2-rc.9-dry src/app/frontend/dist/assets). Smoke walk run 901390079113116: 8 rows PASS (1440x900, 1280x800, wide, phone x light/dark), 0 console errors, 0 4xx/5xx.
No job of the App SP (4d49022c-7466-4c85-97a7-d7ef1ae9567b) running when the walks were submitted.
REQ-498 PASS release dir has exactly 4 files: inspire_installer.py, inspire-app.zip, inspire-assets.tar, manifest.json (ledger: layout unchanged, 4 assets)
REQ-466 PASS serverless run (my-adp, c104w37r1 csv job, rc=0): installed bundle inspire_lib.py identical to code under test (assert), a10 tests a1 (34 fixed columns in order), a2 (no dropped column), a5 (one cell per header) passed on the installed build; no UI surface beyond the CSV.
REQ-467 FAIL (behaviour PASS, 0-errors bar FAIL) run 274234975706958 my-adp, session 1797626212671544968, App above, 1440x900 and 1280x800: no Calculate-for-all button, 18 per-card 'Calculate value at stake' buttons, only 'Calculate value for 1' after ticking one (REQ-784 later reversal), run bar shown is the REQ-769/443 bar. Defect: opening /#/review/<session> as the walk principal (header 'AI: unavailable') fires 18 POST /api/inspire/value/case-plan answering 403 and 18 console errors at each viewport. Repro: run walk467.mjs --session 1797626212671544968. Screenshots reports/c86/c104w37r1sr1_shots/REQ-467_desktop.png, REQ-467_laptop.png. Earlier FAILs (runs 1003762813942515 and c104w37r1's) were a walk-script probe matching button text exactly; fixed in walk467.mjs.
REQ-477 BLOCKED no live check exists: process ask (builders and CI slots); ledger rows REQ-469..476 it asks to confirm are all present in app/docs/requirements/ledger.md.
REQ-491 BLOCKED no live check exists: read-only audit ask; its NOT MET items 466 and 467 are walked above, 464/465 are outside this task.
D-33 cleanup done on my-adp: App inspire-c98-c104w37 (delete issued, state UNAVAILABLE while removing), workspace folders c98c104w37, Shared/inspire-c98-c104w37, Shared/inspire-ai/apps/inspire-c98-c104w37, all walks/c104w37r1* folders. Installer job 116711945749918 already gone. Shared schema amrali_semunity._inspire left (pre-existing, not mine).
No sys_session_message sent from this session.
DONE 2fd5300cd
