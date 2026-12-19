REQ-091 NOT-PROVABLE my-adp 162251448299622 (frontend suite, c47pin_REQ-091 + buildNext*), my-gcp 1096019743684573: run FAILED before any test: FileNotFoundError npm (REQ-1471). Screen row: walk at final build.
REQ-092 NOT-PROVABLE my-adp 1054578527193710 (shell suite, genieFirstLoad.test.mjs): FAILED before any test: FileNotFoundError npm (REQ-1471). Screen row: walk at final build.
REQ-099 NOT-PROVABLE no serverless-runnable test: Save-busy tests are node (frontend/shell suites), blocked by REQ-1471 (npm missing, runs 162251448299622, 1054578527193710). Screen row: walk at final build.
REQ-101 NOT-PROVABLE c47Req101Report.test.mjs and c43BuildFailOptions.test.mjs live in app/frontend/test, outside the CI runner's frontend root (app/frontend/test/ui), and node suites fail on serverless (REQ-1471). Not run.
REQ-104 NOT-PROVABLE my-adp 162251448299622 (c47pin_REQ-104 + buildNext*), my-gcp 1096019743684573: npm missing (REQ-1471); backend buildNext.test.js run 922145617521477: OSError Exec format error 'node' (REQ-1471). Screen row: walk at final build.
Summary: 0 PASS, 0 FAIL on test content: all 5 runs (3 my-adp, 1 my-gcp probe, plus backend) died on the image (npm missing / node exec format), so no code defect found and no fix made. my-aws not tried (paused). Retrying is pointless until REQ-1471 is fixed. Created no Apps, schemas or jobs to delete (D-33).
DONE dc69bda34
