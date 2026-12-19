REQ-443 ON-DEV: fix 000e8f08c (value run bar reuses BackgroundRunBar: Open, Stop, Dismiss) on origin/dev 4490d0130; live walks PASS at 1440x900 and 1280x800 in 733b3b390. Re-run on this branch: app/frontend/test/valueBulk.test.mjs 16 pass 0 fail; app/frontend/test/ui/c65wk1_REQ-441a-443.ui.test.mjs 4 pass 0 fail (bar above list at both viewports, Stop ends the run, Open lands on the running use case).
REQ-443 ALREADY-ON-DEV 000e8f08c test/ui/c65wk1_REQ-441a-443.ui.test.mjs (4 pass), test/valueBulk.test.mjs (16 pass); no new code needed, no new test needed (existing tests cover it).
APP: none (no code commit)
Created assets (D-33): none. Not walked live this session (already walked PASS on dev).
DONE PLACEHOLDER
