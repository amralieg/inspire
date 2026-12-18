# q1237 result (REQ-1237, High)

REQ-1237 NOT-WALKABLE 0ff89ebb9 origin/dev already satisfies the row: the fixruncheck work landed as dd62fed26 (REQ-793, C65-CLS5K: run check answers each ask inside 10 s, settles inside 45 s), 406812e22, 1056ab196, b48a03b78 (re-ask helper app/frontend/src/lib/runCheckAsk.js) and 8e972b301 (C36-W2-01), with ec52035f5 merged on top. Row is test/CI-only (the file that "hung"), no UI behaviour to walk.
Evidence: `node --test test/c37bRunCheck.test.js` from app/backend on origin/dev 0ff89ebb9: 9 of 9 pass, 0 fail, 0 cancelled, 102 s, exit 0. This is a local run on a worker Arclet (not serverless); the coordinator's serverless CI is the formal proof.
Root cause of the recorded "never green, file hangs": with app/backend and app/frontend node_modules missing (react, express), the spawned server.js exits with MODULE_NOT_FOUND / ERR_MODULE_NOT_FOUND and the file ends 'Promise resolution is still pending' after the 300 s timeout (reproduced here before installing). Not a code defect; no source change made. A fresh checkout needs `npm ci` in app/backend and app/frontend first.
Created assets: none (no App, job, alert, dashboard or Genie space), nothing to delete (D-33).
Skipped: none. Ledger row stays for the coordinator to close (I did not edit the ledger).

DONE 0ff89ebb9
