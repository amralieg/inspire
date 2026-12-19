# c104w93r1 result (continues c104w93) (REQ-586a, REQ-587a, REQ-593a)
Branch scratch/c98_c104w93 from origin/dev aa1381c5c. Lines added/removed: src 0/0, tests 0/0 (no code change needed, all three rows already on dev).
REQ-586a ON-DEV, no UI surface: thin notebooks + inspire_lib (4c02f88a1, 9280e4af5), one value spec schema (e8d6b5572), JS value runner (183a42139); prior result q586a (1f47cb151) tests pass. Live check pending on the installed build.
REQ-587a ON-DEV: Top 2 by value default restored (ce86d75af), plan_id restamp (a25e3d0d9, ef8927134). Live walk pending.
REQ-593a ON-DEV: unreadable table never tickable, Ask-for-SELECT (e21f599ea, 5c8261d21); earlier my-uae walk left PENDING (wkc4r2sr3sr3). Live walk pending.
Fixture: schema amrali_wwi.c98_c104w93_src on my-gcp with customers(120), products(50), orders(200), events(180), column comments. Wheels built via proxy; dry-run release v1.6.3-rc.3 assembling (settings ~/rcset_c104w93.json, work folder work/c104w93).
Release: dry-run v1.6.2-rc.3 of c104w93 head 3d855e3c6 (first try failed: tag v1.6.3 did not match agent v1.6.2; second failed: --assets must be the extracted tar folder). Installed on my-gcp as scratch App inspire-c98-c104w93, installer run 536503213099983 TERMINATED SUCCESS. Wizard-skipped proof, Discover run and row walks NOT done yet (time budget).
Created (D-33 cleanup pending): App inspire-c98-c104w93, schema amrali_wwi.c98_c104w93_src, workspace folder c98c104w93, install catalog/schema from installer.
SETUP-SKIP PASS installed build v1.6.2-rc.3 dry-run of 3d855e3c6, App inspire-c98-c104w93 on my-gcp, served assets index-BWby2VSo.js and index-BHxzpTyg.css, envSkipsSetupWizard=true, no wizard text, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, walk run 683824205384073, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png.
Discover start walk submitted: run 585391105425703 (journey --phase start on amrali_wwi.c98_c104w93_src).
