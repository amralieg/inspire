REQ-1052 ROOT-CAUSE FIXED test_c66_agent_nameerr depended on the default /Workspace assets folder being absent; with assets installed (my-gcp, my-aws) the read succeeds so nothing raises. Not a chmod/root issue (the test never chmods).
REQ-1052 FIXED test now patches builtins.open so any /Workspace/ read raises FileNotFoundError; asserts unchanged (InspireAssetError, "assets file"). commit 5605a4c30
REQ-1052 PASS must-keep: current code, 1 passed locally (python 3.12 venv)
REQ-1052 PASS must-fail: gone() calling a not-yet-bound helper (the NameError bug) made the test FAIL; notebook restored, git clean
REQ-1052 PASS closing grep: other chmod tests (v120_integration_3 write-dir test, v107_b18 log-file test) are not unreadable-folder, one already skips as root; no other site changed
REQ-1052 PASS noCompanyNames 9/9, cmp agent notebook copies identical, bundle script leaves no diff
REQ-1052 NOT-RUN old test on a real installed-assets workspace (cannot create /Workspace here); coordinator's my-gcp/my-aws CI is the proof
DONE 5605a4c30
