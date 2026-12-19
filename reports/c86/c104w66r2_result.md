# c104w66r2 (REQ-776, REQ-777, REQ-778, REQ-779, REQ-780) branch scratch/c98_c104w66 from origin/dev f3d5c064c
REQ-776 ON-DEV 7e1259f64, e316078ba (sliders on each step, Formula bar Edit lands on the step); live walk pending (walk776.mjs)
REQ-777 ON-DEV 7c645a603, 54d413b8e (Edit panel Keep / Let me add manually / Recalculate); live walk pending (walk777.mjs)
REQ-778 NOT-IN-APP it is the global skill amr-prompt-understanding: added step 2b (commas split asks, double quotes = emphasis, CAPITALS = focus) and step 6b (on-screen breakdown before dispatch, non-blocking); pushed on amralieg/claude branch scratch/c98_c104w66 at b759c07, not merged to main (main of the rules repo is not this builder's branch)
REQ-779 ON-DEV 1cf239b8a, c36537276, b5d01d017 (value box = score box); live walk pending (walk779.mjs)
REQ-780 ON-DEV 9cc451ca2, 938d3f081, 641956d3c, e4e3cfd54 (ROI box removed); live walk pending (walk780.mjs)
Fixture: schema c98_c104w66_src in the existing catalog (customers 120, products 60, orders 200, events 150 rows, column comments).
Build: dry-run v1.6.2-rc.9 of this branch; scratch App inspire-c98-c104w66 on my-gcp; installer run 178707940388520 submitted on my-gcp (settings ~/rcset_c104w66.json, work ~/c98w/c104w66/it/work, release in work/v1.6.2-rc.9-dry/release).
Walk specs on branch: app/scripts/live_walk/walk776.mjs walk777.mjs walk779.mjs walk780.mjs (each takes --session; 776 and 780 are new, not yet run).
To clean up (D-33): App inspire-c98-c104w66, installer job and walk jobs, schema c98_c104w66_src (drop only that schema), workspace folder c98c104w66.
Continuation: installer run 178707940388520 failed on infrastructure (App compute stayed STARTING 5 min, step create_app_and_find_sp; no product error); App compute is ACTIVE now. Rebuilt dry-run v1.6.2-rc.9 of branch head 4801414b2 (leak scan 0 hits) and resubmitted the installer on my-gcp (same profile: the fixture schema lives there).
SETUP-SKIP PASS first install (run 738949405221612 SUCCESS on my-gcp), App inspire-c98-c104w66, walk run 480152473312409: envSkipsSetupWizard=true, no Setup Wizard text, served asset index-BWby2VSo.js, 0 console errors, 0 4xx/5xx, desktop and laptop.
JOURNEY-START FAIL walk run 231677925503487: W03_data "the App service principal cannot read amrali_wwi.c98_c104w66_src": root cause is config, the install catalog was amrali_wwi and the installer never grants the App on its own install catalog (inspire_setup.granted_catalog_env drops it). Fix: reinstall with install catalog c98_inst1410g and amrali_wwi as data catalog (no GRANT run by this builder).
