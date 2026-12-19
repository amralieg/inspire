# cr327 result
REQ-327 ALREADY-ON-DEV 6e18ce464 app/agent/tests/unit/rc2_date_filter_scope_test.py: 10 passed on origin/dev; 10 failed on the pre-fix commit a2195c659 (parent of e80ada8d6) with the same test file
REQ-327 ON-DEV: TRY_CAST date expression shared by bounds, scope probe and WHERE; a column with no dates, an empty scope and a NULL scope sum are notes (shell_core CHECK_NOTE), dates in scope that bounds missed stay a failure; NULL-sum case added by 8409a66a4
No app or agent change needed; no live walk (NOT-WALKED, no code change).
DONE 6367150dd
