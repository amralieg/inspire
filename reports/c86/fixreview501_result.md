# fixreview501: C94-REVIEW-CONSOLE-ERRS review13 CHANGES (R1, R2)

R1 PASS anchored the "not found" alternative to (table|view|schema)( or view)? not found in app/backend/lib/inspireFeedback.js; two negative tests in valueTotalsAccepted.test.js (column error on the ledger stays 5xx) fail on faef82ba2 and pass now. Commit 3d2e7e58a.
R2 PASS runPlans, candidateRoutes, matchRoutes, wizPlanRoutes, inspireImplement (2375, 2913) and sqlStatements use isMissingTableError / the new isMissingObjectError (table or catalog, used by server.js too). Response shapes unchanged. Commit 3d2e7e58a.

Lines: src +21 -12 (+ sqlStatements: 2 lines), tests +59 -0 (6 files).
Tests (each fails on faef82ba2, passes now): valueTotalsAccepted (2 negative), c36Candidates, c46MatchAccepted, c33WizB, d6RunPlans, inspireImplement (DELTA_TABLE_NOT_FOUND takes the missing branch). Local: 18 + 157 pass, noCompanyNames 9/9, notebook cmp ok, bundle no diff, premerge 11/13 (only the 2 reports/ root-tree failures).
Closing grep (TABLE_OR_VIEW_NOT_FOUND, app/backend, no tests): inspireFeedback.js:18 (the detector), inspireImplement.js:2380 (synthetic text), sqlStatements.js converted; left on purpose: macroRoutes.js:11 NO_ACCESS (a permission/access classifier, not a missing-table detector).
No live walk (backend change; full CI on serverless is the coordinator's). No App, job, alert, dashboard or Genie space created.
DONE 3d2e7e58a
