# c104w12r3 (continues c104w12r2) (REQ-599, REQ-619, REQ-654, REQ-665, REQ-762), live walk on my-gcp, continues c104w12r1

Build: dry-run release v1.6.2-rc.9 of origin/dev d136a950c, leak scan 0 hits, nothing published; assets tar sha256 dc60687d84b9a1a44cfa39343a10b038aa379e9657dea9dbfc7af7a38447eefd.
Install: workspace installer run 183073253181169 SUCCESS on my-gcp, scratch App inspire-c98-c104w12r2 RUNNING at https://inspire-c98-c104w12r2-8259555029405006.gcp.databricksapps.com, install catalog amrali_wwi (existing, none created), workspace folder c98c104w12r2.
D-1: amrali_wwi holds no data tables (only _inspire, default, q0874n_inst, all empty), so Discover runs on the existing read-only samples.tpch tables (customer, orders, lineitem, part, supplier); nothing created, no grants.
Setup-skip walk walkSetupSkipped.mjs: run 695627879312076 my-gcp, result folder /Workspace/Users/<me>/walks/c104w12r2/c104w12r2_20261218T205935Z (not read yet).
Discover start walk journey.mjs --phase start: run 622369610930654 my-gcp, result folder .../c104w12r2j_20261218T210024Z (not read yet).
Created (D-33 cleanup owed): App inspire-c98-c104w12r2, installer run 183073253181169, workspace folder c98c104w12r2, walk folders under walks/c104w12r2.
SETUP-SKIP PASS setup wizard skipped on the installed build: run 695627879312076 my-gcp, 1440x900 and 1280x800, skip=true, no wizard text, served assets index-BWby2VSo.js and index-BHxzpTyg.css, console 0, page errors 0, bad responses none.
DISCOVER-START PASS Discover launched through the App UI on samples.tpch tables: run 622369610930654 my-gcp (wizard rows J01-W09, M01 all PASS, console 0, 4xx/5xx none), Discover session 1797627776093849655, Discover job run 210983263664592 (RUNNING at 21:06Z).
WAITING 210983263664592 my-gcp when the Discover run ends, run journey.mjs c104w12r3 -- --phase review --session 1797627776093849655, then walk REQ-599, 619, 654, 665, 762 at 1440x900 and 1280x800 (App inspire-c98-c104w12r2 still installed), then D-33 cleanup
