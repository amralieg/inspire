# ft61 result (base origin/dev c707eb7a, branch scratch/c98_ft61)
No source change: every row is already on dev, so nothing needed building. No live walk was done (a later walk builder does that).
REQ-655 ON-DEV b342c7a4 (fail-first test) with the footer in CalculateValueDialog.jsx; test/ui/c26Sw3bValueScreens.ui.test.mjs run on c707eb7a: 14 pass, 0 fail (REQ-655 1440 and 1280: footer button at the same y on every step; Accept and save beside Back on the last step)
REQ-656 ON-DEV 55310140 (17 default columns plus level and filter columns, within 20); test/req610Overview.test.mjs run on c707eb7a: 6 pass, 0 fail (counts real workbook header columns)
REQ-657 ON-DEV 12c12d04 (summary, figure tiles, value map; no use-case table; no build order; Download Excel on Use cases tab); test/ui/resultsNav.ui.test.mjs 'Overview shows the executive summary first...' run on c707eb7a: pass (18 pass, 0 fail with c33WizA1Start in the same run)
REQ-AUD-04 ON-DEV 6235f43c (Data step notice with Request access and Leave them out from /api/run/check; the check is asked again on entering each wizard step); test/ui/c33WizA1Start.ui.test.mjs 'REQ-AUD-04' x2 pass. Gap, stated plainly: there is no scan at app load before the wizard opens; the check runs when the wizard's Data step opens and on each later step. If Amr wants an app-load scan, the first file to change is app/frontend/src/App.jsx (call /api/run/check once on load).
REQ-AUD-06 ON-DEV 2e294302 (A builds, B runs then builds, C runs, one catalog, no cross-person grant); backend/test/req_aud06_three_person_cuj.test.js run on c707eb7a: 1 pass, 0 fail. It is picked up by the always-run glob in `npm test` (node --test backend/test/*.test.js). The live-walk version of the three-person scenarios remains for a walk builder.
Created assets (D-33): none (no App, job, alert, dashboard or Genie space).
Note: the first clone was refused by the GitHub rate limit; repo was built with git init plus fetch --filter=blob:none of dev.
DONE c707eb7a
