# cr767 (REQ-767, ledger-only row; Match work parked from rc.7)
REQ-767 ALREADY-ON-DEV 4490d0130: each parked item is merged on dev with a fail-first test.
- W2-04 silent failed start: REQ-762 19499664f; test backend/test/c33Fail1ReviewLaunch.test.js 3/3 pass, ui/c33Fail1RefusedStart.ui.test.mjs.
- W2-02 / W2-04 Monitor and Review: C36-W2-02 10dbd49e5, C36-W2-04 835cee91a; test frontend/test/c38d02MatchBox.test.mjs.
- match3 tiles: REQ-764 24e351d04 (ui/c33Match3Order.ui.test.mjs). match4-6 score, extract+edit list, narrowing: REQ-765 d4c6cff3e, REQ-766 69358ecde, REQ-763 5ba25caf7; test frontend/test/c47MatchWizardLists.test.mjs (c47 + c38d02: 8/8 pass); agent test_req766_match_stages.py exists, not run locally (no pytest).
- W2-01 pills: decided tests pin six/seven pills (f87d12902, b516780b7); not edited.
- Match steps and finalizer: c33_match1 a5f2f653b, c33_fin1 869a00ce5.
- NOT-WALKED: T-MATCH-100 and ACC-01 live walks (no live proof run; W2-05 Monitor waiting and W2-01 pill count have no dedicated check here). No code changed; no Apps, jobs or alerts created.
- Node suites: GitHub CI run for this branch not cited (no code change).
DONE 746ace87a
