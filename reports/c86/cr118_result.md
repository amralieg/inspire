REQ-118 ALREADY-ON-DEV 6bccea573 app/agent/tests/unit/rc14_key_measure_test.py 3 passed on origin/dev 6e18ce464 (pytest, app/agent); same test errors 3/3 on the tree before the fix (6bccea573^); call sites: _key_measure_swap, _drop_unmeasurable_use_cases wired in the agent notebook (swap at measure time, drop before the final use case list)
REQ-118 ON-DEV: swap to the nearest measurable value, else mark unmeasurable, else drop the use case from the final list; test exists, no new test needed. APP: none (no code change)
DONE 355d9b157
