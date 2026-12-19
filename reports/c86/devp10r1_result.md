Build under test: origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9. Continues devp10 (rows copied below, PENDING lines replaced).
Original runs: py 493052738910940 SUCCESS (70 passed); backend 483144779577970, shell 425438622465074, frontend 533677425696236 FAILED on serverless my-adp: OSError Exec format error 'node' (infrastructure, no test ran; ledger REQ-1471 OPEN). Resubmitted once on my-gcp (before the Governor 17 rule; no further my-gcp runs): shell 31511326363186 FAILED FileNotFoundError npm; frontend 94410784385420 FAILED FileNotFoundError npm; backend 526321813178203 FAILED node ran but Cannot find module 'express' (runner has no npm ci for backend). All are the REQ-1471 runner defect, not product failures.
Targeted py rerun my-adp 308918943658707 (req539 + req531b files): 16 passed, 0 failed.
Local node runs (this Arclet, supporting only, not the serverless proof): shell focus.test.mjs + focusSpec.test.mjs 18/18 pass; backend c23Sec01 4/4 pass; backend sec01_at1 + sec02_at1 + sec02_at2 69/69 pass; frontend helpMeChoose.test.mjs 11/11 pass.
REQ-518 TESTS-PASS py serverless 493052738910940 (sec01_s6b_sources 2, sec01_s6b_viewer_scope 1, sec01_w8_policied_wiring 3 passed); backend node suites NOT proven on serverless (REQ-1471), local 73/73 pass; live identities check stays BLOCKED (q518c)
REQ-531 TESTS-PASS py serverless 308918943658707 (req531b_compare_reads_test.py 9 passed), UI half is walk at final build
REQ-537 BLOCKED serverless shell focus tests need REQ-1471 (runs 425438622465074, 31511326363186); local only: 18/18 pass; walk at final build
REQ-538 BLOCKED serverless frontend helpMeChoose needs REQ-1471 (533677425696236, 94410784385420); local only: helpMeChoose.test.mjs 11/11 pass, browser helpMeChoose.ui.test.mjs not run; walk at final build
REQ-539 TESTS-PASS py serverless 308918943658707 (test_req539_focus_spec.py 7 passed); shell focusSpec local pass, serverless shell BLOCKED by REQ-1471; walk at final build
Created nothing to delete (no App, job, schema or folder beyond the CI runs' own snapshots). Not worked on: the serverless node runner fix (REQ-1471, fix brief c104fx08); no product FAIL found, so no code change.
DONE 529729248
