REQ-380 ALREADY-ON-DEV app/backend/test/req380GroupReason.test.js::empty group list names the cause [walk spec app/scripts/live_walk/walk380.mjs, not run]
REQ-392 ALREADY-ON-DEV app/agent/agent/app_shell/web/test/req392AgentHidden.test.mjs::no Agent entry for experience agentic/both/ui [walk spec app/scripts/live_walk/walk392.mjs, not run]
REQ-397 ALREADY-ON-DEV app/agent/agent/app_shell/web/test/req397RecordPanel.test.mjs::REQ-397 one primary action, short secondary row, one note box at 1440x900 and 1280x800 [walk spec app/scripts/live_walk/walk397.mjs, not run]
REQ-399 ALREADY-ON-DEV app/agent/agent/app_shell/web/test/req399ExplainInPlace.test.mjs::Explain in place, no Genie panel, not echoed in the Genie thread [walk spec app/scripts/live_walk/walk399.mjs, not run]
REQ-405 ALREADY-ON-DEV app/backend/test/req405ModelAccess.test.js::model access preflight (20 pass with launchModelAccess.test.js)
REQ-413 ALREADY-ON-DEV app/agent/tests/unit/req413_table_coverage_test.py::masters ride along, join groups, coverage gate (27 pass with req700c27_signal_readout_test.py)
NOTE walk specs use selectors from the UI tests and were not run live; REQ-380 live proof needs a column with no values, REQ-405 and REQ-413 R6 need an installed build.
STEP1 serverless py run my-gcp 601416549550342 sha 2315b58b05 files req413_table_coverage_test.py,req700c27_signal_readout_test.py (result: see STEP1RESULT line)
REQ-580 ALREADY-ON-DEV app/agent/tests/unit/req580_alltables_test.py::test_1..test_6 (all-tables mode: no classifier, rule-only labels)
REQ-591 ALREADY-ON-DEV app/agent/tests/unit/req591_stream_use_cases_test.py::test_a..test_must_keep [walk spec app/scripts/live_walk/walk591.mjs, not run; the data-run-state selector is a guess]
REQ-593b ALREADY-ON-DEV superseded by REQ-593d in the ledger (Amr: "Supersedes REQ-593b"); proof is req593dReadableTables.test.js, no separate code
REQ-593c ALREADY-ON-DEV app/frontend/test/req593cInfographicDefault.test.mjs::infographic page in the PDF by default [walk spec walk593c.mjs, not run]
REQ-593d ALREADY-ON-DEV app/backend/test/req593dReadableTables.test.js::REQ-593d/593e launch hands the job the tables the person can read (+ req593e_readable_tables_test.py); builder SP grant and Request Access status not re-proven here, live walk owed
REQ-593f ALREADY-ON-DEV app/frontend/test/req593fPdfLabels.test.mjs + req593fPptxLabels.test.mjs::labels, disclaimer, PDF/PPTX aligned [walk spec walk593f.mjs, not run]
REQ-593g ALREADY-ON-DEV app/frontend/test/c98Req593gUcPageSlide.test.mjs::one page and one slide per use case with the id [walk spec walk593g.mjs, not run]
