# fixinstsetup result (C74-INSTSETUP-DECIDED, High)

## Decision D-C87-INSTSETUP
Option (a), already on dev: no new change. Commit c9f1706a9 on origin/dev (2026-12-14, "run() returns None for an
incomplete install and the entry point fails the job (C74-INSTSETUP-DECIDED, C66-INST-NODEPLOY)") resolved the
conflict ci070 found:
- `app/installer/inspire_setup.py` `run()`: when `build_runtime_context` reports `ready` false it returns None (the
  banner names the empty picker). This satisfies the decided probe in `app/backend/test/inspireSetup.test.js`
  (MAIN_PROBE: `run(...) is None and ran == []`).
- `inspire_installer.py` `inspire_install_main()`: a None context raises "The install stopped before it changed
  anything ... Nothing was deployed", so the job fails loudly (C66-INST-NODEPLOY).
- `app/installer/test/test_redact.py::test_a_setup_that_stops_before_any_step_is_a_failure_not_a_success` asserts
  both halves in one test (entry point fails with "Nothing was deployed"; `run()` itself returns None).

Reasoning: (a) keeps the user-visible failure loud and alters no decided assertion; option (b) (fixture ready true)
is unnecessary. Adding another fail-first case would duplicate the existing one (DRY), so none was added.

## Verification on origin/dev c048bab06
- backend: `node --test backend/test/inspireSetup.test.js` (from app/): 16 tests, 16 pass, 0 fail, 0 skipped.
- installer: `python -m pytest -q -p no:cacheprovider --timeout=600 app/installer/test/test_redact.py
  app/installer/test/test_setup.py app/installer/test/test_req521_installer.py`: 159 passed, 0 failed.
- Not run: the other 24 installer test files (out of scope; slot limit of 3 files per run). Local run only, not
  serverless evidence.

## Diff
Lines added/removed: src +0/-0, tests +0/-0 (this result file only).
DONE c9f1706a9
