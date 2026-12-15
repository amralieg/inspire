C78-SETUP-STUB-CONNECTTIMEOUT FIXED. Root cause: the `requests` stub in app/installer/test/support.py (used only when `requests` is not importable) lacked exceptions.ConnectTimeout (and the rest of the exception hierarchy) and requests.get/post/put/patch/delete. test_setup.py::GenieCodeInstallCheckTest::test_a_busy_or_silent_gateway_is_not_a_verdict raised AttributeError in blocked mode. Fixture only; no assertion, threshold or expected value changed; no product code touched.

Fix: stub exceptions now RequestException(OSError) > HTTPError, ConnectionError, Timeout > ConnectTimeout(ConnectionError, Timeout), ReadTimeout; get/post/put/patch/delete raise ConnectionError (no silent fake network). All exceptions accept response=.

Method: "blocked" = PYTHONPATH sitecustomize meta-path finder that makes `import requests` raise ImportError; "real" = requests 2.31.0. All 20 installer test files that use support.py, one file per run (unittest discover, pytest 9 in a throwaway venv for the 3 pytest-importing files).

Stub-caused reds (before): 1, test_setup.py blocked (ConnectTimeout). All other files identical in both modes.
Per file, before -> after (real | blocked):
- test_setup: 135 ok | 134 ok + 1 error -> 135 ok | 135 ok
- test_redact: 10 ok | 10 ok (unchanged, fixed by fixredactred)
- test_starter: 48 pass, 1 fail, 2 skip | same, unchanged after (identical in both modes, NOT stub-caused; a notebook-parameter install-stop assertion, left for the coordinator as a separate issue)
- test_req521_installer: 14 pass | 14 pass, unchanged
- test_sec02_at1_catalog_manage: 12 pass | 12 pass, unchanged
- all-green, unchanged in both modes: c44_grant_verify 3, c51_agent_files 10, c59_ft06c 1, c65_install_grant_entity 2, fx69_manage_grants 2, gateway_models_grants 5, local_files 3, model_access 11, model_access_worlds 9, model_service_parity 1, read_catalogs 30, release 27, release_folder 9, value_ledger 4, w61_install_safety 3.
Not run: test_all_pick_unreadable_rights, test_app_users_access, test_c46_grant_readback_browse, test_c68_agent_sidecar, test_rc3_01_settable_scopes, test_sec01_at2_static_grants (do not import support.py).

Closing grep (requests.<attr> in app/installer/test and inspire_setup.py): delete, exceptions.{HTTPError,ConnectTimeout}, get, models.Response, patch, post, put, utils.quote; all exist in the stub. Lines: +25 -5 support.py (test support), 0 src.
noCompanyNames.test.js: 9 pass.
DONE 15bd4562f8
