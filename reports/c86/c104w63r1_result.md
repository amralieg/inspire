# c104w63 (REQ-663, REQ-664, REQ-665, REQ-666, REQ-667): Generate docs rows, live walk on my-gcp

Code status: all five rows are already on origin/dev (no code change needed): REQ-663 89c931f21, REQ-664 fb266d41a and e59909d50, REQ-665 6392ae465, REQ-666 e0dcebf71 and 3fb72638b, REQ-667 b5ea5f254 plus the agentPdf.js executive summary. Earlier ft12 result: ON-DEV for all five, no live walk.
Build: dry-run release v1.6.2-rc.9 of origin/dev a02fed1a7, leak scan 0 hits, nothing published, assets tar sha256 88df12999994.
Install: installer run 472433681487484 failed (App compute still STARTING after 5 min, platform delay, not a build fault); re-run 758492951439612 SUCCESS. Scratch App inspire-c98-c104w63 RUNNING at https://inspire-c98-c104w63-8259555029405006.gcp.databricksapps.com, catalog amrali_wwi (existing), workspace folder c98c104w63.
Walks submitted: setup-skip run 855224623479677, docs rows run 711373548131945 (walkc104w63.mjs, commit 049b94188), both my-gcp.
Created (D-33 cleanup owed): App inspire-c98-c104w63, installer runs above, workspace folder c98c104w63, walks folder walks/c104w63.

## c104w63r1 (continuation)
SETUP-SKIP PASS run 855224623479677 my-gcp: installed App v1.6.2-rc.9 skips the Setup Wizard at 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx.
First docs walk 711373548131945 FAIL (walker defect, not product): it opened the read-only demo route, where bulk selection is off by design (showcase), so no row tick box existed (ERR screenshots show the demo Review page). Fix: walk a real finished run via --route; a probe walk (run 741504953256622) listed the App's sessions.
Re-run on real run 1797630837832686570 (8 use cases, finished, editable): run 428055049884896 my-gcp, results folder walks/c104w63/c104w63r1docs_20261218T230955Z.
Created (D-33 cleanup owed): App inspire-c98-c104w63, workspace folder c98c104w63, walks folder walks/c104w63, docs saved by the walk under the run's folder.
WAITING 428055049884896 my-gcp export-dir walks/c104w63/c104w63r1docs_20261218T230955Z (results.json, files/), analyse files/ PDFs offline for REQ-666 (no page images) and REQ-667 (one-page exec summary), write one line per REQ-663..667, then D-33 cleanup
