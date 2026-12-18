# c104w39r1 live walk (continues c104w39) (REQ-525, REQ-527, REQ-529, REQ-530, REQ-534)
Build: dry-run v1.6.2-rc.9 of origin/dev d136a950c, installed once on scratch App inspire-c98-c104w39 (my-aws, installer run 836349142500410 SUCCESS). App URL: https://inspire-c98-c104w39-7474654331476930.aws.databricksapps.com
Served assets: assets/index-BWby2VSo.js, assets/index-BHxzpTyg.css
SETUP-SKIP PASS walk run 451222894269342, 1440x900 and 1280x800, /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png in /Workspace/Users/amr.ali@databricks.com/walks/c104w39_20261218T205924Z
REQ-525 BLOCKED pending a finished discovery session (journey start run 479787572843058, fixture amr_ali_cat_02.c104w39_fx.customers,orders)
REQ-527 BLOCKED pending a finished discovery session and a generated App
REQ-529 BLOCKED pending a finished discovery session
REQ-530 BLOCKED pending a finished discovery session
REQ-534 BLOCKED pending a finished discovery session
Created, to delete under D-33: App inspire-c98-c104w39, schema amr_ali_cat_02.c104w39_fx (2 tables), grants to the App SP and walk identity on amr_ali_cat_02, workspace folders c98c104w39 and walks/c104w39_*
Discovery: walk run 479787572843058 SUCCESS (my-aws), Discover run 767728300846276 TERMINATED:SUCCESS, session 1797627952599989933. Rows 525/529/530/534 and 527: 527, 530 and 534 live in the generated App (Build MVP), 525 in the Inspire App documents wizard, 529 on every Inspire App screen.
Submitted on my-aws against the installed build: review walk 511902663998951, documents walk 98022048092985 (REQ-525), Build MVP walk 440865308610081 (REQ-527, 530, 534 need the generated App), REQ-529 walk (walk529.mjs, new)
WAITING 440865308610081,98022048092985,511902663998951,896043458899556 my-aws fetch each run's results.json from its walks folder (c104w39r1mvp_20261218T212013Z, c104w39r1docs_20261218T212013Z, c104w39r1rev_20261218T212013Z, c104w39r1w529_20261218T212103Z), record 525 from docs, 529 from walk529, then run the generated-App walks (walk527 --genapp, REQ-530 results page, REQ-534 explainers) on the App the MVP walk built, then D-33 cleanup
