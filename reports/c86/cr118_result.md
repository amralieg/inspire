REQ-118 ON-DEV: ALREADY-ON-DEV 6bccea573 app/agent/tests/unit/rc14_key_measure_test.py 3 passed on origin/dev 6e18ce464 (pytest, app/agent); the same 3 tests fail 3/3 on 6bccea573^ (red before the fix). Call sites in the agent notebook: _key_measure_swap (swap at measure time), _drop_unmeasurable_use_cases (drop before the final use case list). No code change, no new test needed; no live walk (NOT-WALKED, none required). Created no Apps, jobs or other assets.
APP: none
DONE db2a89a02
