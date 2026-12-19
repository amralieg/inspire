# c104w70 result (base origin/dev f3d5c064c; dry-run build v1.6.2-rc.9 of that head; no src or test lines changed: 0 added, 0 removed)
REQ-782 on dev already (value wizard "Your adjustments" step, formula bar, adjustment rows: 7e1259f64, b140f3edc, 6f9504b5c, 4b789f474; tests app/frontend/test/ui/c33Wz3StepAdjustments.ui.test.mjs); no code to build. Live walk pending.
Fixture: schema amrali_wwi.c98_c104w70_src on my-gcp with customers (100), products (50), orders (200), events (150) rows, column comments.
Build: dry-run release v1.6.2-rc.9 of f3d5c064c, leak scan 0 hits. Installer run 790756458491039 on my-gcp, scratch App inspire-c98-c104w70, catalog amrali_wwi.
Created (for D-33): App inspire-c98-c104w70, schema amrali_wwi.c98_c104w70_src, workspace folder c98c104w70.
Next: check installer run SUCCESS and wizard skipped; start one Discover run on the schema in the UI; then walk the value dialog (REQ-782) at 1440x900 and 1280x800.
SETUP-SKIP PASS installed App (v1.6.2-rc.9 of f3d5c064c, installer run 790756458491039 SUCCESS) on my-gcp, serverless run 139158276504304: envSkipsSetupWizard=true, no Setup Wizard text, served assets index-BWby2VSo.js and index-BHxzpTyg.css, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png (1440x900, 1280x800).
Discover start walk submitted (journey.mjs --phase start on the four c98_c104w70_src tables): run 929826410057924. REQ-782 value-dialog walk follows once Discover finishes.
W03_data FAIL walk run 929826410057924 (my-gcp): App service principal could not read amrali_wwi.c98_c104w70_src because amrali_wwi was also the install catalog, so the installer skipped the data-catalog grant. Config cause, no product change; reinstalling with install catalog c98_proofoutcome1 and amrali_wwi as a data catalog.
WAITING installer-reinstall my-gcp when done: re-run journey.mjs --phase start via submit_walk.py, then --phase review and the REQ-782 walk, then D-33 cleanup
