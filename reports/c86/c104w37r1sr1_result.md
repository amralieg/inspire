# c104w37r1sr1 result (REQ-466, REQ-467, REQ-477, REQ-491, REQ-498)
Continues c104w37r1s (branch scratch/c98_c104w37r1s). Build: dry-run release v1.6.2-rc.9-dry of origin/dev d136a950c.
Scratch App: inspire-c98-c104w37 on my-adp, https://inspire-c98-c104w37-7405617889454112.12.azure.databricksapps.com
SETUP-SKIP PASS serverless probe run 44757166503546 (my-adp): /api/defaults envSkipsSetupWizard=true, route lands on /#/home, agentVersion v1.6.2-rc.9.
ASSET-HASH PASS served index-BWby2VSo.js is present in the built release dist (c104w37 work v1.6.2-rc.9-dry src/app/frontend/dist/assets). Smoke walk run 901390079113116: 8 rows PASS (1440x900, 1280x800, wide, phone x light/dark), 0 console errors, 0 4xx/5xx.
No job of the App SP (4d49022c-7466-4c85-97a7-d7ef1ae9567b) running when the walks were submitted.
REQ-498 PASS release dir has exactly 4 files: inspire_installer.py, inspire-app.zip, inspire-assets.tar, manifest.json (ledger: layout unchanged, 4 assets)
REQ-477 PENDING (process ask, no UI surface)
REQ-491 PENDING (audit ask, no UI surface)
REQ-466 PENDING csv check
REQ-467 PENDING walk run 1003762813942515 (first attempt FAILED only because walk467.mjs matched button text "Calculate value" exactly; the real card button reads "Calculate value at stake"; regex fixed)
