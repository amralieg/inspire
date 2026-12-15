# fixvt403: C75-VALUETOTALS-403
Root cause: sessionHidden (app/backend/server.js) read the session scope once; a failed read became an empty scope, and an empty scope hides the session from everyone but its launcher, so a person who can open the session got 403 on value/totals (and value, value/estimates, run-figures, which share refuseHiddenSession). Fixed on dev by 7641c6359: the scope is read as the App, then as the person; a read failing both ways throws 503/500, never 403. Closing grep: refuseHiddenSession/sessionHidden are the only scope check on all four routes (SHARED_CHECK in the test).
Fail-first tests: app/backend/test/sec02_at2_session_routes.test.js (colleague gets 200 on value, value/totals, value/estimates, run-figures; always-failing read is an error); 29/29 pass on this tree. No new product code needed.
Frontend: useValueRead (lib/useValueLedger.js) and the other totals callers already catch a failed read, so nothing is logged by the app when totals are unavailable; no change.
R01_desktop PASS 1440x900, walk run 738073739255614 (my-gcp), build c7841cd1b (contains 7641c6359), App inspire-c80-walk078 (existing, owned by another builder, not created or deleted here), /#/review/<finished session>: value/totals 200, no console error, no 4xx/5xx, shot C75-VALUETOTALS-403_desktop.png
R02_laptop PASS 1280x800, same run, value/totals 200, no console error, no 4xx/5xx, shot C75-VALUETOTALS-403_laptop.png
Added walk script app/scripts/live_walk/walkvaluetotals403.mjs. Created nothing to delete (D-33): no App, job, alert, dashboard or Genie space.
DONE 927c5343f
