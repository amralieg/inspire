REQ-336 ON-DEV: e80ada8d6 (v1.5.3-rc.2 squash of the rc.2 lanes onto rc2/int) is an ancestor of origin/dev 6e18ce464. Lane commits d0a9010fe and 9236567df are not objects in the repo and not reachable from dev, so history of app/scripts and app/agent/tests/unit/ledger_leak_gate_test.py on dev starts at the squash. Re-run on this build: app/agent/tests/unit/ledger_leak_gate_test.py 39 passed, 0 failed; app/backend/test/noCompanyNames.test.js 11 pass, 0 fail.
No code change and no new test: the existing leak-gate test covers the behaviour (a fail-first case is not possible, there is no pre-fix commit on dev).
NOT-WALKED: no UI or agent change. origin/rc2/int is not in the local mirror and the private names file was not available, so the name grep over rc2/int history was not run; the ancestry check is the evidence.
APP none
DONE c65df24d6
