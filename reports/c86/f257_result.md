REQ-257 (Important, HANDOFF) decision (a): already fixed on origin/dev f8b593a78; the sub-items exist and are tested.
- Unmerge on Merge-tab rows: records.undo "Unmerge" (entity_matching.json), test/unmergeUndo.test.mjs (pass).
- Per-row Reopen and Unassign (owner clear): src/records.js REOPEN, UNASSIGN; test/workReopen.test.mjs (pass).
- "Data refreshed" and "App published" shown separately: src/freshness.js; test/ops.test.mjs (pass).
- List reload after a change: Records.jsx acted() bumps refresh at once, no 15 s wait; covered by unmergeUndo "reloads".
- The earlier live FAIL (c104w30r4sr1/2s) clicked Accept and expected the row under "Merge 0". Accept writes In progress (ACCEPTED in src/records.js); only the Merge choice (status Done) fills the Merge tab. That was a wrong-tab expectation in walk_c104merge.mjs, not a defect. New test test/req257_accept_vs_merge.test.mjs pins it (2 pass; fail-first not possible on case (a)).
Local run: 49 tests pass across unmergeUndo, workReopen, ops; 2 pass in the new file; noCompanyNames 11 pass; notebook copies identical; bundle leaves no diff.
Not done: no live walk (no App reserved). walks/walk_f257.mjs is written but unrun, so its selectors are unproven.
REQ-257 FIXED test app/agent/agent/app_shell/web/test/req257_accept_vs_merge.test.mjs READY-TO-WALK (already on dev; walk script walks/walk_f257.mjs, shots go to walks/f257/)
DONE f094663e5
