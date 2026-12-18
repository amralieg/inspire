# c104w01 result (build: dry-run v1.6.2-rc.9 of origin/dev c0272a693)
INSTALL PASS dry-run release (leak scan 0 hits) installed on my-aws scratch App inspire-c98-c104w01 via drive_install.py, installer run 184332281443713 SUCCESS, deployment SUCCEEDED, App running
SETUP-WIZARD PASS home loads straight to the product page (no wizard) at 1440x900 and 1280x800; smoke run 1003849302395924 SUCCESS, status 200, 0 console errors, 0 page errors, 0 4xx/5xx; shots reports/c86/c104w01_shots/HOME_1440x900.png, HOME_1280x800.png (served asset hash not captured by the smoke walk)
REQ-179 BLOCKED not walked: needs a published MVP on the installed build; no walk script in app/scripts/live_walk covers it, and writing one plus a discovery and MVP build did not fit the 3600s budget; no code defect found
REQ-192 BLOCKED not walked: as-is rebuild of a published MVP (zero-valued chart case) needs a built MVP first; same reason
REQ-197 BLOCKED not walked: needs a rebuild forced to fail on a published App, then a check that the live App still serves data; same reason
REQ-210 BLOCKED not walked: needs a rebuild of a published MVP and a Genie definition check for the candidate-view name and no "-v2" App; same reason
REQ-214 BLOCKED not walked: needs a vibe change on a published MVP; lifecycle.mjs covers part of it but needs fixture tables, grants and a ~90 min run; no row screenshots exist
CLEANUP D-33 deleted App inspire-c98-c104w01 (my-aws); the installer job run and workspace folder /Users/amr.ali@databricks.com/c98c104w01 were left (a run cannot be deleted; folder removal is outside owned cleanup); no catalog created
BLOCKED rows REQ-179 REQ-192 REQ-197 REQ-210 REQ-214 not walked: no existing live walk covers them and the MVP build does not fit the budget; a follow-up needs a walk script per row plus fixture tables
