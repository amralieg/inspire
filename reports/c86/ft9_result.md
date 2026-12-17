REQ-828 ON-DEV 715d0552e (Check access now, CheckAccessNow.jsx) test frontend/test/ui/checkAccessNow.ui.test.mjs 2 of 2 pass
REQ-608b ON-DEV 2e9957865 + b8048446b (audit doc docs/testing/req608_ui_audit.md, probe support/uiFlowProbe.js, lane tests) req608Lane2/4/5/7.ui.test.mjs 16 of 16 pass (9+7); the original report.html and lanes.md are not in git (only the audit doc and probe are); nothing left to commit
REQ-829 ON-DEV 3a5f4c773 (ledger_publish --check walk gate) tests ledger_walk_gate_test.py + test_c59_ft06c_req829_test.py 5 of 5 pass
REQ-830 ON-DEV 0922f685d (selectRecommended top 3, Select all/Deselect all, all runs ticked) test frontend/test/c44Top2.test.mjs + d2ClassifyTreeStep.ui.test.mjs 2 of 2 and 12 of 12 pass (c44Top2 in the 8 of 8 run with req821bCompact)
REQ-821b ON-DEV ee884ee3a (compact K/M/B keep one decimal, <$1) test frontend/test/req821bCompact.test.mjs pass (6 tests across 2 files, 8 of 8 with c44Top2); note ledger D-C52-16 says "whole numbers everywhere" while the row and the green test keep one decimal on K/M: left as the row says; an owner call if D-C52-16 should win
No code changed; all five verified on origin/dev e098fb28f by running the tests above. Created no Apps, jobs, alerts, dashboards or Genie spaces.
DONE e098fb28f
