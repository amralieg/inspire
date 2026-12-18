# fixledger result (D-C102-2)

Before (parser check `state_failures`, one distinct state token required in the State column, origin/dev afa25caf1): 1523 of 1599 table rows fail (the brief said 769 of 1453; the file has grown). Most common failing values: Not 503, Urgent 392, In 195, Done 110, "Urgent, Important" 102, DECIDED 52, "Not Done" 37, "Urgent," 36, "In Progress" 25 (+28 with a priority suffix), empty 13, DECISION 7.
After (publisher run on a working copy rebuilt from the first 7 cells of the published rows, temp output, public ledger untouched): 0 of 1599 fail. Tokens: OPEN 912, BUILDING 387, DONE 177, other 6 rows kept with their own token plus note. `--check` on that output exits 0.
Fix: app/scripts/ledger_publish.py: normalize_state (closed -> DONE unless OUT/SUPERSEDED; open -> own token or legacy word, else OPEN; recorded words move to the front of Evidence as "State as recorded: ..."), state_failures wired into --check.
Tests: app/agent/tests/unit/ledger_state_token_test.py: test_row_without_token_fails_check (must-fail), test_legacy_words_map_to_one_token_and_are_kept (must-keep), test_kinds_drive_the_token. All 3 fail on origin/dev's publisher, pass now. ledger_walk_gate_test and ledger_leak_gate_test: 39 pass.
Known: ledger_leak_gate_test.py::test_check_mode_exits_zero_on_the_committed_files now FAILS until the coordinator republishes the ledger (the committed file still has 1523 tokenless rows); I did not edit that test or the ledger.
Judgement calls: legacy "Done"/"DECIDED"/"DECISION" map to DONE, "Not Done" to OPEN, "In Progress" to BUILDING; an open kinds row that records DONE keeps DONE (literal brief). The demo used no kinds file (none available here), so the kinds path is covered by the unit test only.
Gates: noCompanyNames 11/11, notebook cmp ok, bundle leaves no diff. No UI change; no walk, App, job or install needed.
DONE a02619184
