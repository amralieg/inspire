# c105decs: decisions 4a, 4c, 4d, 4g (D-G17-6)

The earlier c105dec branch was never pushed, so this started from origin/dev (fb6fad74e). Nothing was installed, no App, job, schema, dashboard or Genie space was created (D-33: none to delete). No live walk: none of the four changes needs a deployed App; proof is the touched test files below.

4a REQ-1262 PASS | installer deploy wait 20 min, compute wait 30 min, one "Still waiting for ..." line every 2 min | 0aebbf96f | app/installer/test/test_setup.py: 140 pass, 0 fail
4c REQ-570 PASS | no overall Infographics row; infographics are in no overall row and are listed under their use case (useCaseDocFiles) | 5defce3d7 | upg05OtherFiles + c75UseCaseDocFiles: 5 pass, 0 fail
4d REQ-229 PASS | product already never adds action columns (no ADD COLUMNS or "Actions: added" in result_history.txt); the line-303 case now expects none added; line 105 untouched | b5aa38714 | v144_contract_test.py: 97 passed
4g REQ-1410/REQ-406/REQ-826 PASS | product kept; personReads.test.js must-exclude test updated to the current refusal body and table reads | aec49d941 | personReads.test.js: 11 pass, 0 fail
Pre-push: noCompanyNames 11 pass; app/dbx_inspire_ai_agent.ipynb equals app/agent/agent/dbx_inspire_ai_agent.ipynb (cmp); bundle-agent-notebook.mjs left no diff; npm run build in app/frontend exit 0 (dist not committed, features do not commit dist).

## Changed test lines (old -> new, decision)

4a app/installer/test/test_setup.py
- `did not reach ACTIVE after 5 minutes (still {stays}` -> `... after 30 minutes (still {stays}` (4a)
- `was still deploying after 5 minutes` -> `was still deploying after 20 minutes` (4a)
- fixture input of test_a_deployment_that_never_finishes: `polls_to_succeed=99` -> `999` (4a: the wait is now 120 polls, so 99 polls would succeed; the assertion is unchanged, the input still means "never")
- added (no old line): `Still waiting for the deployment (2 min, ` is in the output, and it appears 10 times (the progress line, 20 min / 2 min)

4c app/frontend/test/upg05OtherFiles.test.mjs, the one infographic case
- import `{ overallDocsByFormat }` -> `{ overallDocsByFormat, useCaseDocFiles }` (4c)
- test name `...is listed under Infographics and not under PDF; with none saved there is no such row` -> `...is listed under its use case and in no overall row; there is never an Infographics row` (4c)
- `assert.ok(info, ...)` and `info.files == [the infograph]` -> `no row with id 'infographic'` and `useCaseDocFiles(files,'AI005UC009') == [the infograph]` (4c)
- added: no overall row holds any infograph file (4c). Unchanged: the pdf row is `['Acme_catalog.pdf']`; with no infograph the rows are xlsx, pdf, pptx. c75UseCaseDocFiles.test.mjs untouched.

4d app/agent/tests/unit/v144_contract_test.py (line 105 test untouched)
- `test_a_table_from_before_the_action_columns_gets_them_on_a_sql_engine` -> `..._does_not_get_them_added_on_a_sql_engine` (4d)
- `assert any(p.startswith("Actions: added action_owner, ...") for p in printed)` -> `assert not any(p.startswith("Actions: added") ...)` (4d)
- `assert {k: (run_id, action_status)} == {"a": ("r-2", None), "b": ("r-2", None)}` -> `assert no ACTIONS column is in DESCRIBE of the result table` (4d)
- FLAG for the reviewer: with the action columns dropped, the second run now fails in the merge ("table p has no column action_owner"), it does not carry on. The new case tolerates that (try/except) because the decision only says no columns are added. Say so if the run should instead succeed on such a table.
- Local run note: this case needs duckdb, and the test engine fails on current duckdb 2.0.1 and sqlglot 30.11.0 (no timestamp_micros, ALTER ... SET TBLPROPERTIES, DESCRIBE HISTORY). I ran it with a shim kept outside the repo (a duckdb timestamp_micros macro and two transpile stubs): 97 passed. Without duckdb the case is skipped; without the shim it errors before reaching the changed lines, on the unmodified dev file too.

4g app/backend/test/personReads.test.js, must-exclude test (the one failing test of the file)
- refused body: status 403 unchanged; `{ error: "You can't read 1 source table; ask the owner for SELECT", unreadable: [...] }` -> `{ error: "You cannot read 1 table of this scope, so the run did not start. Request Access to them first, or choose other tables you can read.", unreadable: ['main.s.missing'], request: 'person', permissions: [{ principal, why: 'You cannot read main.s.missing yet.', steps: [], instructions: [], statements: [USE CATALOG, USE SCHEMA, SELECT grants] }] }` (4g, REQ-826)
- person reads of tables: `[missing, orders, returns]` -> `[missing, missing, orders, returns]` (4g: the missing table is now read twice across the two launches in that test)
- Only one personReads test failed on dev. req826RequestAccessCopy (3), sec02_at2_session_routes (41), c33Fail1ReviewLaunch (3), c98PersonScope403 (26), accessRequest (20) all pass on dev unchanged, so no other test needed editing. The other failing test in the c104fx03b report (tab names) is that branch's, not changed here.

Lines: src +26/-15 (inspire_setup.py, artifactFiles.js, ResultsOverview.jsx); tests +33/-18.
DONE aec49d941c5a07147a8a149448d32fa7b41426ff
