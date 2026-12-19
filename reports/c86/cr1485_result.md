REQ-1485 ON-DEV: fix bde68a8c5 (merged to dev in febd13410, mtr148): implement_unparseable_cell_problems + _implement_preview refuse a notebook with an unparseable cell (SyntaxError unterminated f-string) before any run; implement_dataframe_schema_problems sends back createDataFrame without a schema (CANNOT_DETERMINE_TYPE), wired into _implement_cell_problems.
Test: app/agent/tests/test_req1485_generated_notebook_runs.py on dev 5936e0b6b: 5 passed, 0 failed. Fail-first: on bde68a8c5^ (app tree + this test) 4 failed, 1 passed (the unparseable-cell detector pre-existed).
Closing grep: the only non-schema createDataFrame call sites in inspire_lib.py are prompt text (lines 11616, 11617, 11839); the real call at 35859 passes schema=schema.
Checks: noCompanyNames.test.js 11/11 pass; both agent notebook copies cmp-identical; bundle-agent-notebook.mjs leaves no diff. No code change in this branch, so no APP commit.
NOT-WALKED: the 1 h sweep needs a live run; no live walk done (fits only on my-aws, not requested for an on-dev row).
Created nothing (no App, job, alert, dashboard, Genie space).
DONE 740121ee0
