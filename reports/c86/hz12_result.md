# hz12 result (REQ-1229, REQ-1254, REQ-1257, REQ-1376, REQ-1383)
Build: dry-run release v1.6.2-rc.9 from origin/dev 77dfb9587, installed on existing App inspire-c98-o1427b (my-aws), installer run 360003044587115 SUCCESS, App RUNNING. Served asset hash index-DCl4bUAC.js = built index-DCl4bUAC.js (agentVersion v1.6.2-rc.9), read by walk run 183307747399940.
REQ-1254 NOT-WALKABLE ledger row is a status line about amr-asks.sh (outside the repo); no commit on origin/dev names it; no product surface.
REQ-1257 NOT-WALKABLE PDF layout speed with identical output. On origin/dev 77dfb9587 (frontend, node 24, 1 file): test/ui/w86Pdf600.ui.test.mjs 3/3 pass: 600-use-case PDF in 4582 ms (budget 20000), must-keep layout equality pass, must-fail-before pass.
REQ-1229 BLOCKED live walk: needs a freshly built MVP App; an MVP build creates a generated App and every workspace is at 100/100 (never create an App). Code evidence on dev 77dfb9587: app/agent/tests/test_sec02_at1_inside_gate.py 10 passed (covers C82-MVPAPP-403 viewer_gate on a page that reads only the result table).
REQ-1376 BLOCKED live walk: row is the MVP B04 page listing a table owned by another install; needs a built MVP App (same blocker as REQ-1229).
REQ-1383 WAITING wizard start walk (W03, W07_domains) on the installed build, see last line.
WAITING pending-walk my-aws wizard start walk submitted for REQ-1383; read its W07_domains row next
