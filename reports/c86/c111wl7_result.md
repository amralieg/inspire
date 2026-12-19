# c111wl7 result (REQ-199, REQ-331, REQ-067, REQ-214, REQ-329)
Build: dry-run release v1.6.2-rc.9 of origin/dev e0aa876eb (rc_release.py --dry-run, leak scan 0 hits, never published; includes REQ-1419 and REQ-1481..1485). Profile my-aws, existing App inspire-c98-g330 (no App created or deleted). Installer run 545926428638544 TERMINATED SUCCESS.
App: databricks apps get = RUNNING, deployment SUCCEEDED, https://inspire-c98-g330-7474654331476930.aws.databricksapps.com
HASH desktop 1440x900 PASS: served index-DrybXam6.js + index-BHxzpTyg.css = built index-DrybXam6.js + index-BHxzpTyg.css; 0 console errors, no 4xx/5xx; walk run 58285682951119 (hz13_hash.mjs), shot hash_desktop.png.
HASH laptop 1280x800: walk hashl submitted, pending (results folder /Workspace/Users/amr.ali@databricks.com/walks/c98c111wl7/hashl_*).
Portfolio probe run 79828851727215 (probemvps.mjs, SUCCESS): 75 MVPs started, 24 live, 21 apps. These are built from older builds; they cannot prove a fix on this build.
REQ-199 BLOCKED: needs an existing generated App rebuilt in place from this build with the vibe "Use Global grouping"; no rebuild started yet (walks/walk_f199.mjs ready).
REQ-331 BLOCKED: same, needs a rebuilt generated App with a chosen Grouping (walks/walk_f331.mjs ready).
REQ-067 BLOCKED: same, needs a rebuilt money App with a Genie space; KPI vs Genie total, then SQL compare (walks/walk_f067.mjs ready).
REQ-214 BLOCKED: same, needs a rebuilt App after the bar-chart plus filter vibe (walks/walk_f214.mjs ready).
REQ-329 BLOCKED: same, needs a rebuild with a non-recommended Grouping (mvp.mjs --grouping).
No code changed, no fix needed yet (no row has failed on the fixed build). No App, job, alert, dashboard or Genie space created by this session (D-33: nothing to delete; walk runs are serverless jobs that ended).
WAITING 58285682951119-done,hashl my-aws next: read hashl run results; then run probesessions.mjs on inspire-c98-g330 to pick a live MVP session whose App still exists, start walkreq_rebuild.mjs on it (in place, never create an App), and walk the five rows with walks/walk_f*.mjs at both viewports after the rebuild ends
