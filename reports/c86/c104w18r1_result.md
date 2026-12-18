# c104w18r1 result (continues c104w18) (REQ-1142, REQ-1146, REQ-1147, REQ-1149, REQ-1156)
Build: dry-run v1.6.2-rc.9 of origin/dev 17301a1fa (leak scan 0 hits, nothing published). Profile my-aws, catalog amr_ali_cat_02, warehouse 7c313dcbcd3119c1, scratch App inspire-c98-c104w18, installer folder c98c104w18. Local files: ~/c98w/c104w18/it (rcset ~/rcset_c104w18.json, INSPIRE_RC_SETTINGS).
Install: installer run 383239816949360 submitted 19:46:49Z, still RUNNING at 19:57Z.
Created so far (D-33 cleanup owed): App inspire-c98-c104w18, installer job/run above, workspace folder /Users/<me>/c98c104w18.
Rows not yet walked: REQ-1142 REQ-1146 REQ-1147 REQ-1149 REQ-1156.
Next: when run ends SUCCESS, drive walkSetupSkipped.mjs then per-row walks via submit_walk.py (--base /Workspace/..., '--' before walk args) at desktop and laptop; then D-33 cleanup.
Install run 383239816949360 (my-aws) TERMINATED:SUCCESS. App https://inspire-c98-c104w18-7474654331476930.aws.databricksapps.com RUNNING, SP 697858f1-fc04-4418-8376-86222458da82. Fixture schema amr_ali_cat_02.c98_c104w18_fx (customers, orders) created by r1, SELECT granted to the App SP.
SETUP-SKIP PASS walkSetupSkipped.mjs run 717236845234457 my-aws, 1440x900 and 1280x800: envSkipsSetupWizard=true, no Setup Wizard text, served assets index-BWby2VSo.js / index-BHxzpTyg.css, 0 console errors, 0 4xx/5xx; shots SETUP-SKIP_desktop.png, SETUP-SKIP_laptop.png in /Workspace/Users/amr.ali@databricks.com/c98c104w18walks/c104w18r1setup_20261218T195954Z/shots (build v1.6.2-rc.9 of origin/dev 17301a1fa).
