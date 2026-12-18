# c104w05 result (REQ-317, REQ-320, REQ-321, REQ-330, REQ-331)

Build: dry-run release v1.6.2-rc.8 of origin/dev c0272a693, installed once on scratch App inspire-c98-c104w05 (profile my-adp), installer run 782474451481803 SUCCESS.
App URL: https://inspire-c98-c104w05-7405617889454112.12.azure.databricksapps.com  App SP: 5c195456-9e05-43da-ae1d-118a4665cc4b
Served asset hash: assets/index-BWby2VSo.js, assets/index-BHxzpTyg.css
Fixture: amrali_semunity.c79_walkfix (customers, orders, products); App SP granted USE CATALOG, USE SCHEMA, SELECT, READ METADATA.

SETUP-SKIP PASS wizard skipped: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text; 1440x900 and 1280x800; 0 console errors, 0 page errors, 0 4xx/5xx; walk run 747825887587270 (my-adp); shots SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png
REQ-320 PENDING journey walk run 882617080738760 (journey.mjs --phase start) submitted; Discover -> use case -> build Agentic App -> open -> agent answers still to walk
REQ-330 PENDING needs a built App answering a Genie question (headers match columns, one table, no "Asked Genie:" text); after the journey run
REQ-331 PENDING needs a build with a chosen Grouping surviving a repair; after the journey run
REQ-317 PENDING no UI surface (Python suite); serverless run of the suites not started yet
REQ-321 PENDING no UI surface (4 suites incl. repo-root layout); serverless run not started yet

Created for D-33 cleanup (not yet deleted, the continuation still needs them): App inspire-c98-c104w05; workspace folder /Users/amr.ali@databricks.com/c98c104w05; walk jobs/runs 747825887587270, 882617080738760; installer run 782474451481803.

WAITING 882617080738760 my-adp when it ends: export /Workspace/Users/amr.ali@databricks.com/c98c104w05/walks/c104w05j_20261218T193254Z, read results.json for the session id, then run journey.mjs --phase review --session ID --wait, walk REQ-330/331/320 rows at both viewports on the App, run the REQ-317/321 suites on serverless, then D-33 cleanup and DONE
