# wk15r3 (continues wk15r2) (REQ-346 re-walk)
Build: dry-run v1.6.2-rc.9 from origin/dev f45dcc13f (>= 4ca26f988), leak scan 0 hits, nothing published.
Install: installer run 640918804843106 on my-gcp onto the existing App inspire-c98-h479 (no App created or deleted).
Guard evidence: app/agent/tests/unit/rc2_choice_guard_test.py 9 passed on f45dcc13f (pytest, one file).
Earlier builders (g346, h346, q346n) found the method-only repair cannot be forced on an installed App, so no screenshot can prove it.
Walk: run 1047257517612838 on my-gcp (TERMINATED:SUCCESS), App inspire-c98-h479 RUNNING (databricks apps get), walk script app/scripts/live_walk/wk15r2.mjs.
REQ-346 PASS build v1.6.2-rc.9 (dev f45dcc13f, install run 640918804843106) App https://inspire-c98-h479-8259555029405006.gcp.databricksapps.com hash served index-Cvo2vtHT.js + index-BHxzpTyg.css = built app/frontend/dist/assets/index-Cvo2vtHT.js + index-BHxzpTyg.css; Build page #/build opened the newest run at 1440x900 and 1280x800, 0 console errors, 0 page errors, no 4xx/5xx; shots reports/c86/shots/REQ-346_desktop.png, reports/c86/shots/REQ-346_laptop.png.
REQ-346 NOT-WALKABLE for the method-only repair itself: it cannot be forced on an installed App (builders g346, h346, q346n); proof is app/agent/tests/unit/rc2_choice_guard_test.py 9 passed on f45dcc13f.
Created and left behind: nothing (no App, job, alert, dashboard or Genie space; the walk was a one-time submitted run).
wk15r3 re-check: databricks apps get inspire-c98-h479 = RUNNING (active deployment SUCCEEDED, 19:39Z); runs 640918804843106 (install) and 1047257517612838 (walk) both TERMINATED:SUCCESS on my-gcp; dist assets index-Cvo2vtHT.js and index-BHxzpTyg.css match the served hash recorded above; shots present at reports/c86/shots/REQ-346_desktop.png and REQ-346_laptop.png. No new run submitted.
DONE cf620090b
