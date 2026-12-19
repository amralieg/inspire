REQ-076 ALREADY-ON-DEV ba5883d46 (ancestor of origin/dev febd13410): rc14_documents_test + rc14_key_measure_test + rc14_list_drop_test 13/13 pass (pytest, app/agent); fail-first re-proved: with agent source from ba5883d46^ and the dev test, rc14_documents_test gives 1 failed + 5 errors, green on dev source.
REQ-076 ON-DEV: every declared strategy level gets an Excel column (strategy_level_names / _strategy_level_columns in inspire_lib.py); no new test needed, existing tests cover it. noCompanyNames.test.js 11/11 pass.
REQ-076 NOT-WALKED: live proof needs a document job; HARD STOP on generated-notebook jobs applies. Workbook open-and-count-columns still unproven live.
No agent or UI change, so no notebook regeneration. No Apps, jobs or alerts created.
DONE d1551b429
