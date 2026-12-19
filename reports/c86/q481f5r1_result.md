REQ-481 FIXED scratch/c98_q481f5: Monitor page "Discovery effort saved" box now carries the value disclaimer (cherry-picked from q481nr1 859c4d74d; app/frontend/src/pages/MonitorPage.jsx). Test frontend/test/req481MonitorDisclaimer.test.mjs: BEFORE (dev MonitorPage) pass 0 fail 1, AFTER pass 1 fail 0. noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff. Closing grep: ConsultantSavedBox is the only dollar box without a disclaimer (Monitor); Start, Build, Choose, Runs, Implement already hold ValueDisclaimer on dev.
D-34 (recorded by this builder, Amr's recommended-default rule): Review keeps the decided REQ-609 "An estimate, not a promise. Why?" line (newer Amr wireframe, 1 Dec); the pin valueDisclaimer.ui.test.mjs is unchanged. walk481.mjs now clicks Why? on Review and requires the full text after the click. Revert if Amr picks full-text-always-open (that changes the pin).
Live proof: earlier walk q481nr1 (v1.6.2-rc.9, run 96221677041109) already PASSED Monitor, Start and Build at 1440x900 and 1280x800 with the same Monitor fix; Review needs the re-walk with the updated walker on this branch.
Install: dry-run release v1.6.2-rc.9 built from 807fae992 (0 leak hits), scratch App inspire-c98-q481f5 on my-gcp, catalog example_catalog, settings ~/rcset_q481f5.json, work ~/c98w/q481f5/it, workspace folder /Users/amr.ali@databricks.com/c98q481f5/v1.6.2-rc.9. Installer run 137687245382405 submitted on my-gcp.
D-33 cleanup owed: App inspire-c98-q481f5, workspace folders c98q481f5 and c98q481f5w, installer job and walk job.
Installer run 137687245382405 FAILED: RuntimeError App compute did not reach ACTIVE after 5 minutes (still STARTING); compute was ACTIVE afterwards, so the install was resubmitted: run 298195837745708 on my-gcp.
Installer run 298195837745708 SUCCESS on my-gcp; App inspire-c98-q481f5 https://inspire-c98-q481f5-8259555029405006.gcp.databricksapps.com. Walk submitted as serverless run 289329815569045 (walk481.mjs), results /Workspace/Users/amr.ali@databricks.com/c98q481f5w/q481f5_20261219T025342Z.
Walk run 289329815569045 TERMINATED:SUCCESS on my-gcp; build v1.6.2-rc.9 (807fae992), App https://inspire-c98-q481f5-8259555029405006.gcp.databricksapps.com; results.json rows REQ-481_desktop (1440x900) and REQ-481_laptop (1280x800): rag PASS, failures [], 0 console errors, 0 page errors, 0 bad responses, 0 failed requests. Shots in reports/c86/q481f5_shots/.
REQ-481_start_1440 PASS walked Start, disclaimer present; shot REQ-481_1440_start.png
REQ-481_start_1280 PASS shot REQ-481_1280_start.png
REQ-481_build_1440 PASS walked Build; shot REQ-481_1440_build.png
REQ-481_build_1280 PASS shot REQ-481_1280_build.png
REQ-481_monitor_1440 PASS Discovery effort saved box carries disclaimer; shot REQ-481_1440_monitor.png
REQ-481_monitor_1280 PASS shot REQ-481_1280_monitor.png
REQ-481_review_1440 PASS clicked Why? and full text required by walker; shot REQ-481_1440_review.png
REQ-481_review_1280 PASS shot REQ-481_1280_review.png
Note: I could not view the PNGs myself (image reader rejected them; files are valid PNGs of the right size); PASS comes from results.json assertions.
D-33 cleanup done on my-gcp: App inspire-c98-q481f5 deleted, workspace folders c98q481f5 and c98q481f5w deleted; jobs list shows no job named q481f5 or c98 (installer and walk runs were one-time runs). Nothing refused.
DONE a29f47413
