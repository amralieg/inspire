# devp13 result (REQ-1454 harvest of DEV rows), base origin/dev e32c4d162
REQ-AUD-03 NOT-PROVABLE partial: py sec01 wiring/viewer/policied tests PASS on my-gcp run 179284915076688 (11 passed, 0 failed, junit 11/0); installer test_sec01_at2_static_grants PASS my-gcp run 1020739515170841 (2 passed, 0 failed); backend sec01_*.test.js NOT run (node suites unrunnable on serverless, see below); per-matrix-cell walk still owed at final build
REQ-600 NOT-PROVABLE has a screen; frontend suite (c39LabelsUx, r593DataWire, c43WizChoose, c38WizJoins, c33WizA2Discover, launchDiscovery, req649SameSteps, d1Req587Shell) failed to start: my-gcp run 1090871635484738 and my-adp run 935265841239133 both "FileNotFoundError: 'npm'" (known REQ-1471); backend discoveryType/inspireTaskCompute on my-gcp run 993092519472042 and my-adp run 478898577023451: "Exec format error: 'node'"; walk at final build
REQ-601 NOT-PROVABLE same cause as REQ-600 (c47I43Untested.ui, npm absent, runs 1090871635484738, 935265841239133); walk at final build
REQ-602 NOT-PROVABLE same cause (d4Domains, t587Ui05Links, busyNote, d2ClassifyTreeStep ui tests, runs 1090871635484738, 935265841239133); supplementary local only (not proof): backend t587Ui05Links+d2ScopeClassify+sec01_at5_picker 27 tests, 27 pass, 0 fail after npm ci in app and app/frontend; walk at final build
REQ-603 NOT-PROVABLE same cause (t587Ui05Links ui test, runs 1090871635484738, 935265841239133); local t587Ui05Links backend part passes (above); walk at final build
## Serverless node findings (for REQ-1471)
- my-gcp and my-adp: node on PATH gives "Exec format error"; npm absent on my-gcp and my-adp (frontend suite).
- my-uae run 604409565863631 (backend, 13 files selected): node runs, 36 pass / 23 fail of 59; the shown failures are "Cannot find module 'express'" because the runner skips npm ci for the backend suite (serverless_ci_runner.py: `if use != "backend"`). Only 2 of the 23 failure bodies were visible (error text capped at 8000 chars), so the other 21 are not classified.
- No product failure was found, so no fix was made. Re-run rows 600-603 and AUD-03 backend once REQ-1471 is fixed.
## Cleanup (D-33)
Created no App, job, schema or catalog. Only local folders in my own work folder (node_modules, it/).
## Checks before push
noCompanyNames.test.js ran (no failure output); cmp of the two notebook copies: identical.
DONE 657211ece
