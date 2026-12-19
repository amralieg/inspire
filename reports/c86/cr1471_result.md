REQ-1471 ON-DEV: shell and frontend suites refused as GitHub-CI-only (f40e30a75 era, node_refusal), backend refused when app/backend packages are not installed (deps_refusal); test_serverless_ci.py 47 passed on origin/dev 43b998d47.
Remaining site fixed: node found by which() but not executable (OSError Exec format error, runs 1060006220393839 and 993092519472042). New node_exec_refusal probes node --version before the backend suite.
Closing grep: grep -n node_exec_refusal app/scripts/serverless_ci_runner.py (def + 1 call site in main; submitter has no image to probe).
Test: test_a_node_that_is_found_but_cannot_execute_is_refused_not_an_oserror red on origin/dev (AttributeError), green with fix; whole file 48 passed (local, python 3.12). noCompanyNames rc=0; notebook copies cmp-identical (agent unchanged). Lines: +28 -1 (src 16, tests 13 incl.)
Node suites: not run on serverless (hold D-G13-14); GitHub CI run for the pushed branch is the proof of node suites, not yet read. Live walk: NOT-WALKED (CI runner change only, no UI or installed build).
APP fdb6f088a
DONE fdb6f088a
