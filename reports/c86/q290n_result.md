REQ-290 ON-DEV: fix e80ada8d6 (rule_finds_nothing in shell_core.py decides from flagged records or exception measures; an all-zero chart with nothing flagged is a plain note, a real 0 from a bug stays strict). Earlier branch scratch/c98_q290 (result q290_result.md, DONE afa25caf1) found the same; nothing is missing in code.
REQ-290 PASS (tests) origin/dev 86ad7a2fa: pytest p87_zero_exception_chart_test.py + rc2_zero_chart_test.py = 24 passed. With shell_core.py restored to e80ada8d6^ all 24 error (fail-first; errors, not assertion failures, so the pre-fix file lacks the symbols the tests call).
REQ-290 1440x900 BLOCKED-NOT-WALKABLE no published N01-U01 MVP exists on a fresh scratch App; an as-is rebuild needs a full discovery plus build, beyond REQ-1088's 5 min wait rule. No screenshot taken.
REQ-290 1280x800 BLOCKED-NOT-WALKABLE same reason. Evidence in place of the walk: the passing tests above.
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No code change.
DONE c814362b4
