# h290 (REQ-290)
REQ-290 PASS 85941850f (origin/dev already satisfies the row; no code change). Fix e80ada8d6 is an ancestor of dev: rule_finds_nothing in shell_core.py decides from flagged records or exception measures, so an all-zero chart with nothing flagged gets a plain note and a real 0 from a bug stays strict.
REQ-290 tests: p87_zero_exception_chart_test.py + rc2_zero_chart_test.py = 24 passed on dev 85941850f (re-run here, python 3 venv). Fail-first recorded by q290n: with shell_core.py at e80ada8d6^ all 24 error.
REQ-290 live: earlier live walk on dev, commit 583516c22 (c104w04r12): as-is rebuild of a published MVP started (run 951742560898748) and finished TERMINATED:SUCCESS (job run 1026137141214651), Review list shows Open MVP, 0 console errors, 0 4xx/5xx, 1440x900 only; it checks row buttons, not a rebuilt-artifact hash. 1280x800 not run.
REQ-290 new walk on my-gcp: NOT-WALKABLE here: a fresh scratch App has no published MVP; an as-is rebuild needs full discovery plus build, beyond the REQ-1088 5-minute wait rule. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).
Not done: 1280x800 screenshot for REQ-290; rebuilt-artifact hash check.
DONE 85941850f
