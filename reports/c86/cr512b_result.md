# cr512b (REQ-512b)
REQ-512b ON-DEV: ALREADY-ON-DEV febd13410 (origin/dev tip). Pencil rename: UseCaseNameEditor.jsx (aria-label "Rename <name>", used by UseCaseRow.jsx); run total value: data-run-total-value in RunHeader.jsx; value/score boxes (data-value-box, data-score-box, Calculate value action) in the row. Layout wording was refined by REQ-512c/512d/512e (buttons beside the name, boxes at the right); the surviving parts of 512b are on dev.
Tests (app/frontend, 3 files, run on this branch at febd13410): c43ReviewRowLayout.ui.test.mjs + req511Review.ui.test.mjs + c47ReviewLayout.ui.test.mjs: tests 18, pass 18, fail 0 (rename pencil: req511Review test 3; run total value: req511Review test 8, c47ReviewLayout; boxes: c43ReviewRowLayout).
Earlier live walk: REQ-512b PASS on build v1.6.2-rc.9 (aa1381c5c), 1440x900 and 1280x800, 0 console errors (reports/c86/c104w91r9_result.md, commit abfc69898). No new walk: not needed, no code change.
noCompanyNames.test.js: pass. No code commit, no new test (existing tests cover every part). No Apps, jobs or dashboards created.
DONE d34496571
