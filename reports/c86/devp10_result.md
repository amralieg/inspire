Build under test: origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9, serverless on my-adp via app/scripts/serverless_ci.py.
Runs: py 493052738910940 (req539, req531b, req540, req542, p50 focus, u14, sec01/sec02 py), backend 483144779577970 (c23Sec01, sec01_*, sec02_*), shell 425438622465074 (focus*.test.mjs), frontend 533677425696236 (helpMeChoose*.test.mjs).
REQ-518 PENDING backend 483144779577970 + py 493052738910940 (sec01/sec02 tests); no screen proof here, live identities check was BLOCKED earlier (q518c)
REQ-531 PENDING py 493052738910940 (req531b_compare_reads_test.py); UI half is walk at final build
REQ-537 PENDING shell 425438622465074 + py 493052738910940 (focus tests), walk at final build
REQ-538 PENDING frontend 533677425696236 (helpMeChoose), walk at final build
REQ-539 PENDING py 493052738910940 (test_req539_focus_spec.py) + shell 425438622465074 (focusSpec.test.mjs)
WAITING 493052738910940,483144779577970,425438622465074,533677425696236 my-adp read the four run outputs (counts per suite), fill one PASS/TESTS-PASS/FAIL line per REQ, fix any FAIL with a fail-first test, then write DONE <sha>
