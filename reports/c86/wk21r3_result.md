# wk21 result (REQ-645)

Base: origin/dev f45dcc13f (contains 4ca26f988, febd13410). Build: dry-run v1.6.2-rc.9 from f45dcc13f, leak scan 0 hits, App zip sha256 16375bb4eea3.
Install: run 801446083395715 on my-gcp into the existing App inspire-c98-rc7 (no App created). Walk script app/scripts/live_walk/walk645.mjs taken from 9f8305e79 (v645r5).
Prior evidence read: h645 (REQ-645 fixed in code, wb27r2 walk PASS at d3e8b1a94 on my-aws, an ancestor of dev); no walk on a dev build at both viewports yet.

REQ-645 PENDING: installer run 801446083395715 started 19:35:54Z.

Install run 801446083395715 SUCCESS; App inspire-c98-rc7 RUNNING at https://inspire-c98-rc7-8259555029405006.gcp.databricksapps.com, SP 781e404a-ad48-456d-9157-c737da7d1753; no active job of that SP on my-gcp (26 active runs checked). Built hash index-Cvo2vtHT.js (tracked dist at f45dcc13f lineage).
Submitted on my-gcp: walk645 run 594469280805272 (results /Workspace/Users/amr.ali@databricks.com/walks/wk21r1_20261219T194659Z), hash probe run 49010086054887 (walks/wk21r1probe_20261219T194859Z).
wk21r2: probe 49010086054887 SUCCESS, served assets contain index-Cvo2vtHT.js = built hash. Walk 594469280805272 FAILED on a walk-script bug (strict-mode: '[data-permission-advanced] summary' matched the nested SQL summary; product not at fault, console=0 page=0 bad=none). Fixed in walk645.mjs (':scope > summary') with a test that fails before and passes after, commit 8a900e7aa. No job of SP 781e404a-ad48-456d-9157-c737da7d1753 active on my-gcp before resubmit. Resubmitted walk645 run 542578959888839 on my-gcp, results /Workspace/Users/amr.ali@databricks.com/walks/wk21r2_20261219T195922Z, schema amrali_wwi._inspire.
wk21r3: run 594469280805272 failed on the walk-script strict-mode bug (fixed in 8a900e7aa); its resubmit 542578959888839 on my-gcp is TERMINATED:SUCCESS, results walks/wk21r2_20261219T195922Z, both rows PASS, console/page/4xx-5xx/failed-request lists empty, 'cannot ask for access' occurrences in walk log: 0.
REQ-645 PASS build f45dcc13f App https://inspire-c98-rc7-8259555029405006.gcp.databricksapps.com hash index-Cvo2vtHT.js=index-Cvo2vtHT.js viewports 1440x900,1280x800 clicks: Permission Required dialog, Advanced opened via its own summary, Copy, statement box scroll; run 542578959888839 my-gcp shots reports/c86/shots/REQ-645_1440x900.png reports/c86/shots/REQ-645_1280x800.png
D-33: no App, job, alert, dashboard or Genie space created by this session (existing App inspire-c98-rc7 reused).
DONE 1b20505d4
