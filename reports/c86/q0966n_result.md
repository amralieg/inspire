REQ-0966 PASS (code on dev, no code change) origin/dev c0272a693: the only defect ever found in _grant_data_catalogs (schema mode never called it) is fixed by f1dfda14e, an ancestor of origin/dev. Call sites grepped: app/installer/inspire_setup.py:2328 (schema mode), :2581 (normal mode). Every statement runs through _wait_statement (120s cap), so no hang path. test_read_catalogs + test_gateway_models_grants: 40 tests OK (python3 -m unittest, run in app/installer/test). Earlier result: scratch/c98_q0966 (DUPLICATE, DONE 932dcbfca). Missing: nothing in code. "Close hung devwalkA" is a coordinator action, not a code change.
REQ-0966 1440x900 n/a not walkable: installer-only backend change, no UI surface, so no screenshot exists; evidence is the grep and the 40 passing tests above.
REQ-0966 1280x800 n/a not walkable: same reason as 1440x900.
D-33: no App, job, alert, dashboard or Genie space created, nothing to delete.
DONE 0c794a1c3
