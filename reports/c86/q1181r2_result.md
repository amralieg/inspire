# q1181 result (REQ-1181)

REQ-1181 is a walk-tracking row (wizard exploration walk, both viewports; REQ-054/062 blocked until the MVP build is walked). It names no code defect, and origin/dev has no earlier fix attempt for it. REQ-1116 (5a64e1fb6 and earlier) already removed the wizard source refusal at walk setup. Step 3 is the live wizard walk on my-adp.
Build: origin/dev 5a64e1fb6, dry-run v1.6.2-rc.7 (scratch, not published). First installer run 42162069624395 failed on a dry-tag mismatch (my tag, fixed). Re-submitted installer run 646070666470157 as scratch App inspire-c98-q1181 on my-adp.
q1181r1: installer run 646070666470157 SUCCESS; App inspire-c98-q1181 is RUNNING on my-adp (https://inspire-c98-q1181-7405617889454112.12.azure.databricksapps.com). Fixture grants made on the scratch fixture catalog (App SP and walk identity). Wizard walks submitted: 1440x900 run 514696107136146 (results /Workspace/Users/amr.ali@databricks.com/walks/q1181r1_20261218T131228Z), 1280x800 run 59643205660905 (results .../walks/q1181r1lap_20261218T131252Z).
REQ-1181 PASS 10aa39ac6 (build origin/dev 5a64e1fb6, dry-run v1.6.2-rc.7, installer run 646070666470157): wizard exploration walk at 1440x900 (run 514696107136146, results walks/q1181r1_20261218T131228Z) and 1280x800 (run 59643205660905, results walks/q1181r1lap_20261218T131252Z) on my-adp, App https://inspire-c98-q1181-7405617889454112.12.azure.databricksapps.com. Clicks: Home, Get Started, Start, Path (discover from data), Data (Let me choose, 4 tables), Classify, Links, Filters, Domains, Review, Launch, Monitor.
J01_home PASS desktop 1440x900 and laptop 1280x800: 0 console errors, 0 page errors, 0 4xx/5xx, 0 failed requests
J02_getstarted PASS both viewports: 0 console, 0 4xx/5xx
W01_start PASS both viewports: 0 console, 0 4xx/5xx (GET /api/inspire/value/totals 200)
W02_path PASS both viewports: 0 console, 0 4xx/5xx
W03_data PASS both viewports (Let me choose, 4 tables): 0 console, 0 4xx/5xx
W04_classify PASS both viewports: 0 console, 0 4xx/5xx
W05_links PASS both viewports: 0 console, 0 4xx/5xx
W06_filters PASS both viewports: 0 console, 0 4xx/5xx
W07_domains PASS both viewports: 0 console, 0 4xx/5xx
W08_review PASS both viewports: 0 console, 0 4xx/5xx
W09_launch PASS both viewports: discovery launched (runs 356109766244278 at 1440, 240385758117400 at 1280), 0 console, 0 4xx/5xx
M01_monitor PASS both viewports: 0 console, 0 4xx/5xx
Served asset hash = build: index-D2IlyBSx.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css served at both viewports and present in app/frontend/dist/assets of this branch. 24/24 rows PASS (12 per viewport), one screenshot per row kept in the workspace results folders (not committed: screenshots can show account identifiers).
D-33 cleanup on my-adp, verified by get: App inspire-c98-q1181 deleted; jobs 348182464492436 and 1009783882255078 (the two walk-launched discovery runs, cancelled) deleted; workspace folder c98q1181 deleted. Kept: the two walks/ result folders above (evidence). Fixture grants on the scratch fixture catalog left in place (not created assets). Nothing skipped, nothing refused.
DONE c3b85a916
