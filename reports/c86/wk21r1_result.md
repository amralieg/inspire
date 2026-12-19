# wk21 result (REQ-645)

Base: origin/dev f45dcc13f (contains 4ca26f988, febd13410). Build: dry-run v1.6.2-rc.9 from f45dcc13f, leak scan 0 hits, App zip sha256 16375bb4eea3.
Install: run 801446083395715 on my-gcp into the existing App inspire-c98-rc7 (no App created). Walk script app/scripts/live_walk/walk645.mjs taken from 9f8305e79 (v645r5).
Prior evidence read: h645 (REQ-645 fixed in code, wb27r2 walk PASS at d3e8b1a94 on my-aws, an ancestor of dev); no walk on a dev build at both viewports yet.

REQ-645 PENDING: installer run 801446083395715 started 19:35:54Z.

Install run 801446083395715 SUCCESS; App inspire-c98-rc7 RUNNING at https://inspire-c98-rc7-8259555029405006.gcp.databricksapps.com, SP 781e404a-ad48-456d-9157-c737da7d1753; no active job of that SP on my-gcp (26 active runs checked). Built hash index-Cvo2vtHT.js (tracked dist at f45dcc13f lineage).
Submitted on my-gcp: walk645 run 594469280805272 (results /Workspace/Users/amr.ali@databricks.com/walks/wk21r1_20261219T194659Z), hash probe run 49010086054887 (walks/wk21r1probe_20261219T194859Z).
WAITING 594469280805272 my-gcp when both runs are TERMINATED: read probe.json assets (must contain index-Cvo2vtHT.js), read walk645 results (both viewports, dialog text has no "cannot ask for access"), copy shots to reports/c86/shots/REQ-645_<viewport>.png, write the REQ-645 line, push
