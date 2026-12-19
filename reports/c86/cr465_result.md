REQ-465 ALREADY-ON-DEV c50dfa014 (fix: ID cell links the use case via HYPERLINK to #/review/<run>/<id> in xlsxDoc.js; acceptance test 0c744c461 landed before the fix) app/frontend/test/ui/c24ExcelGroups.ui.test.mjs: 6 tests, 6 pass, 0 fail, run locally on origin/dev 4490d0130; test (c)(d) and (d) assert the HYPERLINK on every row ID cell, plain text without an App address.
REQ-465 ON-DEV: no code change needed; no new test needed (covered). Live walk: NOT-WALKED (row is covered by the c104w36r2 walk, which failed on an unrelated step: demo review refuses Generate).
No Apps, jobs, alerts, dashboards or Genie spaces created.
DONE e529624f5
