REQ-001 ON-DEV e80ada8d6 f75e7f1fa; wizardOneScreenDecision.ui.test.mjs 7/7 pass
REQ-002 ON-DEV e80ada8d6; implementWizardApp.test.js 17/17 pass
REQ-003 ON-DEV 4a377957c ce7e4f23e; c47pin_REQ-003.ui.test.mjs 1/1 pass
REQ-004 ON-DEV 1e417f4e5 (REQ-100 Build Data step, mentions REQ-004); req004MoneyFieldsVisible.ui.test.mjs 1/1 + wizardMeasureParts.ui.test.mjs 3/3 pass; not live-walked, ledger rc.8 FAIL (blank inputs) not re-walked
REQ-005 ON-DEV 46f1a5f72; c47pin_REQ-005.test.mjs 2/2 pass
REQ-006 NOT-CODE audit of merged refs; no commit or test names it; not verified further
REQ-008 ON-DEV 1ee85a5be 191f0af8c 404700b91; bulkWindows.test.mjs 5/5 pass
REQ-009 ON-DEV 99f31ed03 e80ada8d6; c47pin_REQ-009.test.mjs 1/1 pass
REQ-011 ON-DEV 2c8c9bf4d 6a95b05bd 8fc70d741 5ab4475e5 734886e3d; v261_siblings_test.py 10/10 pass
REQ-012 ON-DEV (no commit names it, sha not found); rc7_a2c_page_grouping_test.py 24/24 pass
REQ-013 ON-DEV ba17e163f 70e6065c4; sectionHelp.test.mjs 13/13 pass
REQ-014 ON-DEV 0990bd908; c47pin_req014_test.py 2/2 pass
REQ-017 OPEN no commit or test names REQ-017 (only 7554f81db, not reviewed); header simplification unverified
REQ-019 ON-DEV 46f1a5f72; c47pin_REQ-019.test.mjs 2/2 pass
REQ-022 OPEN-UNVERIFIED commits 80ceb44d8 bdb28e583 6288b868d (6288b868d is on dev); rc15_l1_scope_read_gate 38/38, rc7_fixscope3a 14/14, rc7_fixscope3c 11/11, v207 14/14, rc14_space_sql_scope 5/5 pass; ledger rc.8 live FAIL (whole-table SQL) not re-walked
REQ-024 ON-DEV 8a5584dac 79968c4e8; c65wk1_REQ-024.ui.test.mjs 2/2 pass (card figures render); live publish of values not walked
REQ-025 OPEN no commit or test names REQ-025; run-level total at stake and saved unverified
REQ-028 ON-DEV b6f7e02ff ed205fd30; genieAnswerView.test.mjs 9/9 pass
REQ-029 ON-DEV c1f067f2c; c47pin_req029_test.py 2/2 pass
NOTES: no code changed, no fixes made (REQ-017, REQ-025 and REQ-022 not triaged for a fix: time budget exceeded, elapsed 6956s of 2400s). Pre-push checks not run (result file only). Nothing created on Databricks. GitHub clone was rate-limited; repo seeded from a sibling clone and fetched.
BLOCKED time budget exceeded; 19 rows classified, REQ-017 REQ-025 REQ-022 still need a fix or decision
