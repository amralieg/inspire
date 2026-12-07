# W76 brief: 'Advanced' instead of 'More filters' (REQ-658) and the log readout (REQ-700-c27)
Branch: scratch/w76-658. Base SHA: 6e5263f0aa5b236b4b72bedb36ca9f914b3bb8d7. Read W_SETUP fully (browser: step 5). Read REQ-658 and REQ-700-c27 in app/docs/requirements/ledger.md and audit/W72_rows.md (git show origin/scratch/w72-ledger:audit/W72_rows.md).
1. REQ-658: rename the label as the row asks (the owner decision is newer than the tests that assert the old label). Change the app; existing tests asserting the old label are 'contradicts REQ-658': list them with file:line, do not edit them. NEW fail-first test asserting the new label.
2. REQ-700-c27: build the log-to-UI readout the row asks for with minimum code and a NEW fail-first test.
Report TASK DONE/PARTIAL <SHA> with src/test +/- and raw fail/pass lines by sys_session_message to the coordinator.
