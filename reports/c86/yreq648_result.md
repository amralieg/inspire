# yreq648 result (REQ-648, Medium feature)
Step 1: origin/dev 327664c63 satisfies Review and start (select/deselect all, none blocked, Waits) and Runs Active/Deferred tabs (3ded0b2b7, 10ead13af, a25e3d0d9). The Next best run line was still dropped when a plan has no benefit text (live FAIL in q648r1 and q648r2); that fix never reached dev.
Step 2: fix carried from q648r2 (RunsPage.jsx: line shows whenever a next run exists, benefit appended when present). Closing grep: git grep -n "nextBest" app/frontend/src shows the one site, RunsPage.jsx. Test: w75Runs648.ui.test.mjs extended with a reason-less plan; BEFORE (dev RunsPage.jsx) 1 fail (TimeoutError waiting for the line), AFTER 2/2 pass with r8RunsQueue. noCompanyNames 11/11, notebook cmp and bundle clean, frontend build ok. Node suites to be proven on GitHub CI (serverless node hold).
Lines: src +2 -2, tests +8 -0 (walk script +25).
REQ-648 FIXED PENDING-LIVE
