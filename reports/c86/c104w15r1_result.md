# c104w15 result (REQ-1102, REQ-1103, REQ-1105, REQ-1106, REQ-1107)
Build: dry-run release v1.6.2-rc.9-dry of origin/dev 17301a1fa, 0 leak hits. Scratch App inspire-c98-c104w15 on my-aws (catalog amr_ali_cat, schema own).
Created for D-33 cleanup: App inspire-c98-c104w15, workspace folder c98c104w15, installer job runs.
Installer run 943497308385602 submitted 19:46Z; wizard-skipped proof and the five row walks are pending its end.
# c104w15r1 continuation (installer run 943497308385602 my-aws SUCCESS)
SETUP-SKIP PASS build v1.6.2-rc.9-dry of 17301a1fa, App https://inspire-c98-c104w15-7474654331476930.aws.databricksapps.com, walkSetupSkipped run 839090895071053 (my-aws): envSkipsSetupWizard true, no wizard text, served assets index-BWby2VSo.js and index-BHxzpTyg.css, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png (1440x900, 1280x800)
Fixtures: readable schema in the second scratch catalog (4 tables copied from an existing fixture, App SP granted USE SCHEMA/SELECT/READ_METADATA); unreadable table is one the walk SP holds only READ_METADATA+USE_CATALOG on (effective grants checked).
REQ-1103 (walk593refusal) PASS build 17301a1fa dry-run rc.9, App inspire-c98-c104w15 (my-aws), run 19185737605792, 1440x900 and 1280x800: Data step > Let me choose > expanded the schema; unreadable table stays listed, reads "No access", no checkbox, names who to ask for SELECT; asset index-BWby2VSo.js; 0 console errors, 0 4xx/5xx; shots R01_593a_refusal_desktop.png, R01_593a_refusal_laptop.png
