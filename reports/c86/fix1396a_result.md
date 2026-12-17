REQ-1396 PASS fix ca92c0a7a cherry-picked clean onto dev as e846b52a8 (list-shaped chat content); v220_demo_chat_model_test 10/10; noCompanyNames 9/9; notebooks cmp ok, bundle leaves no diff
REQ-1396 CI-CAUSE PASS no CI run exists on fix/c91_fixdemogen1 or scratch/c90_fixdemogen1; dev CI itself was red: v169_one_redaction (unrouted error text in implement_served_pages, line 32612 of the agent notebook) plus size/leak checks (LEAK_SCAN_PY secret missing, repo setting, not code)
REQ-1396 R-FIX PASS ed4160dc8 implement_served_pages now routes the page read error through redact_error (notebook and inspire_lib.py, both copies); new r45_shared_app_page_test case fails before, passes after; closing grep: no str(getattr(error, 'message' ...)) left in agent sources
REQ-1396 R-RUN PASS earlier serverless run 948767300673259 (generate_demo_data, fixed script) TERMINATED SUCCESS; its scratch schema no longer exists; no Apps, jobs or dashboards created by this task
TESTS r45_shared_app_page_test 7/7, v169_one_redaction_test 56/56, v220_demo_chat_model_test 10/10, noCompanyNames 9/9
NOT DONE python unit 4/10 v198 size-cap test (agent notebook 5,900,963 B, within 100,000 of cap) passes locally but is near its cap; LEAK_SCAN_PY secret missing is a repo setting
DONE ed4160dc8
