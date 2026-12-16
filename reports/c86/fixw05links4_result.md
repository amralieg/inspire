# fixw05links4 (High C90-W05-LINKS, rows W03-W09)
Build: installed dev build c048bab06; served assets index-B89Kfxt_.js, index-DW2VG1eW.css, ImplementWizard-DhFHSPka.css on both viewports (identical). App https://inspire-c90-w05links-8259555029405006.gcp.databricksapps.com (my-gcp).
Runs: 1440x900 serverless run 263897335479081, 1280x800 run 671313246520492, both TERMINATED SUCCESS. Screenshots: /Workspace/Users/amr.ali@databricks.com/walks/w05l3desktop_20261216T001310Z/shots and w05l3laptop_20261216T001326Z/shots (one per row id). Each row judged from results.json (consoleErrors 0, pageErrors 0, badResponses [], failedRequests 0 on all rows) AND its screenshot (viewed by a Haiku reader; W09 desktop viewed by me).
Cause of the earlier W03 fail (fixw05links3): walk principal lacked SELECT on the fixture tables; granted; no App defect, so no code fix and no fail-first test.
W03 PASS desktop+laptop: clicked Let me choose, ticked the 4 tables (orders_a/b/c, readable_items) under the fixture schema; all 4 shown checked.
W04 PASS desktop+laptop: Classify, 4 in 0 out, catalog and schema listed.
W05 PASS desktop+laptop: Links, 3 links (orders_a/b/c.item_id to readable_items.id).
W06 PASS desktop+laptop: Filters, All rows / Off defaults.
W07 PASS desktop+laptop: Domains, Order (3) and Item (1).
W08 PASS desktop+laptop: Review, 1 run in plan, runs list and Run button.
W09 PASS desktop+laptop: Start clicked, run launched (desktop job run 1003151138414452, laptop 935820392857796), Monitor opened at /#/monitor/<session>/<run> showing Running; "EXAMPLE, NOT A RESULT" cards are the labelled placeholders for the first seconds. Monitor row M01 (desktop, 121 s) showed 25% complete with real steps; both launched job runs ended TERMINATED SUCCESS.
Not worked on: other REQ rows, Medium or lower issues.
Cleanup (D-33) done: App inspire-c90-w05links (deleting); jobs 1017966501316776 and 887575768399841 (created by the walks' W09 launches); install folder /Users/amr.ali@databricks.com/inspire-install-c90-w05links and its _copy.py; schemas c78_walkdev.c90_w05 and amrali_cat.c90_w05_tmp; walk folders w05l2desktop, w05l2laptop, w05l3desktop, w05l3laptop; local /home/amr.ali/c90/fixw05links4 after push. Left: shared installer schema amrali_cat._inspire (not created by this task alone).
DONE f530661f6
