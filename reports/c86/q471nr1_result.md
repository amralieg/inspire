# q471nr1 result (REQ-471), continues q471n

Step 1 (origin/dev 86ad7a2fa): REQ-471 is a verification ask ("test on my aws where ugw is enforced, test on other profiles too"), not a code defect. All fixes are already on dev (merge 2c76dbdb6; earlier cc12ddd8a, 119f6175d, 434dc2b8e). Earlier walks (q471s, q471sr1, q471sr2) passed only on my-adp. Missing was the my-aws walk and a hash check; no code change needed.
Build: v1.6.2-rc.9-dry from dev 86ad7a2fa, installer run 121606847179159 (my-aws, TERMINATED/SUCCESS), App inspire-c98-q471n https://inspire-c98-q471n-7474654331476930.aws.databricksapps.com, catalog amr_ali_cat.
Served asset hash: probe800 run 795743666729479 served index-BWby2VSo.js and index-BHxzpTyg.css; the deployed bundle's frontend/dist/index.html names the same two files. Match. /api/defaults 200, envSkipsSetupWizard true, agentVersion v1.6.2-rc.9.
Walk: walk471.mjs run 935000929258234 on my-aws. No job of the App's service principal was active before the walk. Clicked Get Started (if shown), Start New Discovery, typed Business Name, Next to the Data step, choose catalogs; 15 catalogs listed, no wizard, console, page and 4xx/5xx errors all 0.
Screenshots: reports/c86/q471nr1_shots/REQ-471_desktop.png (1440x900), REQ-471_laptop.png (1280x800).
D-33 cleanup: App inspire-c98-q471n deleted (state DELETING), workspace folders /Users/amr.ali@databricks.com/c98q471n, /Shared/inspire-c98-q471n and /Shared/inspire-ai/apps/inspire-c98-q471n deleted. Skipped (not mine alone, destructive): schema amr_ali_cat._inspire, which other walks also use.
REQ-471_desktop PASS my-aws build v1.6.2-rc.9-dry (86ad7a2fa), App URL above, walk run 935000929258234, 1440x900, hash match
REQ-471_laptop PASS my-aws build v1.6.2-rc.9-dry (86ad7a2fa), App URL above, walk run 935000929258234, 1280x800, hash match
DONE 8c3f85ec4
