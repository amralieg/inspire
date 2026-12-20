# c112wb3 delivery walk (D-G21-4), build v1.6.2-rc.9 dry-run from dev 84d185847, App https://inspire-c98-wb23-7474654331476930.aws.databricksapps.com (my-aws, RUNNING, installer run 1014394303224508 SUCCESS)
SETUP PASS defaults envSkipsSetupWizard=true, no wizard text, both viewports, run 949807878714878, shots reports/c86/shots/SETUP-SKIP_*.png
HASH PASS served index-B2nBWDIc.js = built index-B2nBWDIc.js, 0 console errors, run 423523836098086, shots reports/c86/shots/HASH_*.png
REQ-466 FAIL on demo Review (#/demo/kinds-retail/review) the Excel never finished generating (waitFor timeout 180000ms), Use cases sheet read 0 headers; cause not root-caused (demo is read-only: check whether docs POST is accepted in demo), run 721189786735954, shots reports/c86/shots/REQ-466_*.png
REQ-503 FAIL dialog opens with steps Documents, layouts, What to include, Style, Excel columns, Wording, Review and "Generate 3 files", but after Generate no download buttons appear (waitFor timeout 240000ms), run 747846891747593, shots reports/c86/shots/REQ-503_*.png. Same root as REQ-466 (generation does not land in the demo Review); needs a walk on a real Review session.
REQ-477 NOT WALKED (no product surface; test evidence not collected, time budget)
REQ-482 NOT WALKED (needs --session and --uc from a Review run; walk482.mjs ready)
REQ-498 NOT WALKED (release layout row; test evidence not collected, time budget)
REQ-532 NOT WALKED (time budget)
REQ-533 NOT WALKED (time budget)
REQ-534 NOT WALKED (time budget)
REQ-535 NOT WALKED (time budget)
REQ-536 NOT WALKED (time budget)
Cleanup: no App, job, alert, dashboard or Genie space created (the App inspire-c98-wb23 pre-existed); walk result folders under /Workspace/Users/amr.ali@databricks.com/walks/c112wb3* left in place (delete needs rm, not done).
BLOCKED time budget spent (install and 4 walks took the hour); next builder walks 482, 532-536 and re-walks 466 and 503 on a real Review session, reusing the installed build
