# g1441 (REQ-1441)
REQ-1441 DUPLICATE d28e84d1d of REQ-634 (live walk of generated App, dashboard, Genie space) and REQ-1408 (its in-progress MVP walk). The row's ask, "a walk script that opens the dashboard, Genie and alert", is already on origin/dev: app/scripts/live_walk/walk634.mjs (--genapp, --dash --warehouse, --genie, --alert) with test/walk634.test.mjs. The only open part, opening the dashboard UI with a signed-in browser, is REQ-1231. No code change; no App, job, alert, dashboard or Genie space created, so nothing to clean up (D-33). The live R03-R06 proof needs an MVP build with Dashboard and Alert (about 100 min) and stays with REQ-1408/REQ-634, not started here.
Not done here: live walk of R03-R06 (tracked by REQ-1408, REQ-634); dashboard UI sign-in (REQ-1231).
DONE d28e84d1d
