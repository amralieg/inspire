REQ-415 ALREADY-ON-DEV 43b998d47 app/agent/tests/unit/req415_ai_function_probe_test.py + req415_swallowed_name_error_test.py: 28 passed, 0 failed (pytest, run locally on origin/dev 43b998d47)
Code on dev: 290cb7719, fd755e81e, 9ab397a1e (one documented minimal call per AI function, DESCRIBE pre-check, ai_query fallback, routine-resolved-but-rejected-data = available, timeout = unknown and uncached), f69e4f049 (swallowed NameError/AttributeError, red test 316962ee1).
Not walked live: error texts unverified live (ledger note); no code change, so no notebook or UI regeneration. No Apps, jobs or alerts created.
DONE 21e1ff7c0
