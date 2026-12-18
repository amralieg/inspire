# c104w31 result (REQ-326, REQ-327, REQ-328, REQ-333, REQ-338)
Build: dry-run release v1.6.2-rc.9 of origin/dev d136a950c, installed once on scratch App inspire-c98-c104w31 (my-adp), installer run 298745499409593 SUCCESS. App URL https://inspire-c98-c104w31-7405617889454112.12.azure.databricksapps.com, served assets index-BWby2VSo.js and index-BHxzpTyg.css.
SETUP-SKIP PASS walk run 613088768511906: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx.
Home screenshots per row and viewport (REQ-3xx_desktop.png, REQ-3xx_laptop.png) PASS, walk run 257886709284788: they show the installed App only, they are not the row proof.
Row proof is the suite runs on serverless (my-adp), submitted as run 787153503099144 (targeted, python, backend, shell, frontend). A first run 452826181587675 failed on harness faults (pip quoting) and was cancelled.
WAITING 787153503099144 my-adp read out_targeted/out_python/out_backend/out_shell/out_frontend logs under /Workspace/Users/amr.ali@databricks.com/c98c104w31/suites, write one line per REQ, delete App inspire-c98-c104w31 and the c98c104w31 workspace folders, then DONE
