# c104w107 result (REQ-AUD-11, REQ-AUD-12, REQ-AUD-14)
REQ-AUD-11 NOT-CODE: process gate on REQ-563 (show executive PDFs before shipping); prior finding on origin branches (docs: REQ-AUD-11 duplicates REQ-563/565). No UI surface; nothing to walk.
REQ-AUD-14 NOT-CODE: Drive deck update, outward-facing shared file, no deck URL (ledger D-32); skipped, listed for amr-asks.sh.
REQ-AUD-12 BUILT-ON-DEV: effort-saved counts on Results/Start/Monitor/Runs (commits 1f4566548, e7ff666fd, eedd1b7ac, ad380aa6e); live walk pending.
Fixture: schema amrali_wwi.c98_c104w107_src (customers, products, orders, events) created on my-gcp.
Build: dry-run release v1.6.2-rc.7 of branch head in progress; install to scratch App inspire-c98-c104w107 next.
Build: dry-run release v1.6.2-rc.7 built from branch head (leak scan 0 hits); first attempt failed on an unextracted assets dir, fixed by extracting the assets tar. Install to scratch App inspire-c98-c104w107r1 running.
SETUP-SKIP PASS installed dry-run v1.6.2-rc.7 on scratch App (installer run 221251131598977); serverless run 498652881459582 my-gcp: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, served assets index-BWby2VSo.js + index-BHxzpTyg.css, 1440x900 and 1280x800, 0 console errors, 0 page errors, 0 4xx/5xx; shots reports/c86/shots_c104w107r2/SETUP-SKIP_*.png
REQ-AUD-12 PASS live walk run 70327941528329 my-gcp (walk walkaud12.mjs, added): #/start shows 5 run boxes each with a "Discovery effort saved" box plus the overall band, #/runs and #/home load; 1440x900 and 1280x800, 0 console/page errors, 0 4xx/5xx. Caveat: the shot shows the last page probed (#/runs), not #/start; per-run numbers were not compared across surfaces here (that is covered by the existing tests cf7466786, 47109877f). First attempt (run 862093757264914) FAILed on my wrong routes (#/settings is not routed), not a product defect.
REQ-AUD-11 NOT-CODE process gate on REQ-563, nothing to walk.
REQ-AUD-14 NOT-CODE Drive deck update, outward-facing; skipped, listed for amr-asks.sh.
Lines: src +0 -0; tests/walk +34 -0 (app/scripts/live_walk/walkaud12.mjs).
D-33 cleanup done and verified on my-gcp: App inspire-c98-c104w107r1 deleted, schema c98_c104w107_src (4 tables) dropped, workspace folders c98c104w107r1 and walks_c104w107r2 deleted. No refused deletes.
DONE e036062b1
