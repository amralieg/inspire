# c111wl6 result
Build: dry-run v1.6.2-rc.9 of origin/dev ce44a11c6 (never published). App inspire-c98-c104w09 on my-aws, installer run 977042385063736 SUCCESS, App RUNNING/ACTIVE. Built entry asset index-DrybXam6.js.
Walk runs (my-aws): REQ-482 285206043741090 FAIL (walker could not click the use case: title not in the top 20 rows, patched walk482 to expand "Show all"), re-run 795899325119979; REQ-466 664709842451072 (walk466.mjs, new); REQ-503 first run 133700726619941 FAIL (walk620 needs a run folder grant; replaced by new walk503.mjs on the demo run).
REQ-534 NOT-WALKABLE explainers, TermChip and Explainer live in the generated App (app_shell), reachable only on a built MVP App; Build MVP creates an App, which this brief forbids (never create an App, never target inspire-c98-mvp-*). Local unit test needs the playwright package (absent on this worker) and node suites are on serverless hold (D-G13-14): no PASS claimed.
REQ-535 NOT-WALKABLE Ask Genie layout is in the generated App; same reason as REQ-534.
REQ-543 NOT-WALKABLE Make it yours and tour are in the generated App (walk527 needs --genapp, earlier runs were on my-gcp apps now barred); same reason.
REQ-477 NOT-WALKABLE coordination directive from Amr (capacity priority); no product surface.
REQ-498 NOT-WALKABLE release layout, ledger says DROPPED by Amr ("keep whatever there is now"); release stays 4 files, shown by PUBLISHED in app/agent/release/rc_release.py and the dry-run build I made (inspire_installer.py, manifest.json, inspire-app.zip, inspire-assets.tar); tests app/installer/test/test_req521_installer.py (not run here).
REQ-756 NOT-WALKABLE answer-due comparison (classifier vs more tables per context); a report to Amr, no UI.
REQ-758 NOT-WALKABLE answer-due: create least-privilege test service principals; account step, no UI.
REQ-759 NOT-WALKABLE process rule (auditor verdict per Amr comment); no UI.
# c111wl6r1 continuation (my-aws only; branch scratch/c98_c111wl6r1)
REQ-482 PASS build v1.6.2-rc.9 of origin/dev ce44a11c6 App https://inspire-c98-c104w09-7474654331476930.aws.databricksapps.com hash index-DrybXam6.js=built (served, HASH walk) viewports 1440x900,1280x800 walk run 795899325119979 0 console errors 0 4xx/5xx click: Calculate value dialog, spinner at once, still-working line after 8 s shots reports/c86/shots/REQ-482_1440x900.png REQ-482_1280x800.png
