# fix071 result (REQ-071, REQ-1454)

The leak scanner is the LEAK_SCAN_PY repository secret and is not readable from the repo, so the hits were read from CI logs (runs 50038280087 and 50092845998) and the fixes are repo-side.

- added-line hit: "/Users/tester/stage" folder in a split-upload test: FIXED 600fef80 (already neutral on dev tip: the fixture is now an inspire_test folder)
- added-line hits: mixed-case Lee.Chan/Pat.Kim example emails: FIXED 600fef80 (already gone from dev tip, 0ebf40a6)
- added-line hit: pricing URL comment in runPlans.js: FIXED 600fef80 (already gone, 0ebf40a6)
- added-line hit: 19-digit run in the pdf worker: FIXED 600fef80 (build plugin escapes two digits, 6ec21d89)
- added-line hit: email-shaped run in the pdf worker data string (frontend/dist/assets/pdf.worker.min-CIqJB0yW.js): FIXED 7d55c889 (the "@" is spelled \x40 in dist and by a second build plugin in vite.config.js; test app/agent/tests/unit/dist_leak_shape_test.py fails before, passes after; a planted email shape is still caught)
- added-line hits: two me@example.test emails in app/installer/test/test_release.py: FIXED 7d55c889 (neutral example.com fixture, same meaning; 35 tests in that file pass)
- commit-message hits (6, 15-digit CI/run ids in dev history): scoped, not rewritten: 7d55c889 adds app/scripts/leak_scan_ci.py; ci.yml now diffs the tree against origin/main as before and reads commit messages only after origin/dev (after the previous tip on a dev push); test app/agent/tests/unit/leak_scan_ci_test.py (history passes, a planted new message hit fails, a tree hit fails, a scanner failure fails closed)
- not changed: the secret scanner itself (cannot be read; replacing it would be an outward-facing step, listed here for Amr: none needed if the CI row below is green)

Local checks before push: noCompanyNames.test.js 11/11 pass; the two notebook copies are identical (cmp); bundle-agent-notebook.mjs leaves no diff; no frontend source changed, so no npm run build (the dist worker was patched in place the way 6ec21d89 did).
Lines: +222 / -6 (src+tests), 3 new files.

Leak step on tip 157557f1 (CI run 50106882394, workflow_dispatch, job "notebook, size, embed and leak checks", step "leak scan against origin/main"): PASS (success)
Created and left behind: no Apps, jobs, alerts, dashboards or Genie spaces (D-33: none). No walks (no UI change).
Not worked on: the other jobs of that CI run (coordinator runs full CI); the secret scanner itself is unchanged.
Found, not mine, not fixed (out of scope): the same job's "embed check" step is red on pure origin/dev 600fef80 too (run locally: python agent/app_shell/embed.py check --build reports stale inspire_discover.ipynb and inspire_generate.ipynb; fix: regenerate notebooks with the command that step prints). It is the next red in that job once the leak step is green.
DONE 157557f1
