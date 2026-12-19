# wk32 result (REQ-661)
Build: dry-run v1.6.2-rc.9 from dev f45dcc13f; installer run 76962164922566 SUCCESS on my-gcp; App inspire-c98-wk5 RUNNING (https://inspire-c98-wk5-8259555029405006.gcp.databricksapps.com).
Served assets (walk run 239681419607694): index-Cvo2vtHT.js index-BHxzpTyg.css = built dist/index.html (index-Cvo2vtHT.js, index-BHxzpTyg.css). Hash matches.
First REQ-661 walk (1440x900, 1280x800): harness blocked, the 2 existing runs on the App answer 403 on /api/run/<id> (the launch ledger cannot place them, by design), so no review opened. Not a product FAIL of the row.
Next: journey start phase launches a discovery from the App on the fixture tables; then walk REQ-661 on that run.
WAITING 239681419607694 my-gcp submit journey start run (see below), then re-run walk658_662.mjs --only REQ-661 --session <new run id>
