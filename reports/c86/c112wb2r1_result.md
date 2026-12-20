# c112wb2r1 result (continues c112wb2; scope REQ-655 657 658 659 660 661 662 668 671 701 702)
Build: dry-run v1.6.2-rc.1 from dev 125d413f3, leak scan 0 hits, installed on the existing scratch App (my-aws), installer run 521216236296191 SUCCESS, App RUNNING. No App created or deleted. Setup wizard skipped: walk run 777653656881798, defaults endpoint envSkipsSetupWizard=true, PASS at 1440x900 and 1280x800, 0 console errors. Served hash index-CFJoljsY.js + index-CSziZayJ.css = built (both in the release zip).
REQ-659 PASS build 125d413f3 App scratch App on my-aws hash index-CFJoljsY=index-CFJoljsY viewports 1440x900,1280x800 shots reports/c86/shots/REQ-659_1440x900.png,reports/c86/shots/REQ-659_1280x800.png (run 609509440638638; Runs page, discovery cost button opens the hours; console 0, page errors 0, no 4xx/5xx)
REQ-658 BLOCKED needs a finished run the walk identity may open: the only run returns 403 on GET /api/run/<id> (SEC-02) for the walk identity. Missing: a grant on that run to the walk identity, or a run the walk identity itself launched.
REQ-660 BLOCKED same missing run (demo fallback: Overview did not open)
REQ-661 BLOCKED same missing run (demo fallback has no Build MVP button to compare height with)
REQ-662 BLOCKED same missing run (demo fallback shows no use case checkbox)
REQ-655 BLOCKED not walked: needs the same openable run (value wizard on a use case)
REQ-657 BLOCKED not walked: needs the same openable run; also no walk script exists for the Overview layout
REQ-668 BLOCKED not walked: needs the same openable run to generate a PDF; a page-count walk (one page per use case) does not exist yet
REQ-671 NOT-WALKABLE process row; evidence: rule text in CLAUDE.md section 3 (Behaviour checks and AMBER, REQ-671) on dev 125d413f3
REQ-701 NOT-WALKABLE process row; evidence: CLAUDE.md, app/docs/CLAUDE.md and app/docs/requirements/ledger.md exist on dev 125d413f3; test app/backend/test/repoLedger.test.js (not run here, node CI hold)
REQ-702 NOT-WALKABLE process row (coordinator heartbeat format); no heartbeat file or test for the "Yet to come" row found in the repo on dev 125d413f3, so unproven
Next session: grant the walk identity read on a finished run (or launch one as it), then rerun walk658_662.mjs --session <id>, walk655.mjs, and write a PDF page-count walk for REQ-668.
Created: nothing to delete (finished serverless runs only).
BLOCKED walk identity cannot open any run on the scratch App; 7 of 11 rows unwalked
