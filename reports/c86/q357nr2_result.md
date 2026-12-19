# q357nr1 (continues q357n): REQ-357 (High)
On dev already: inspire_note_value_fact + purpose='training' whole-table read (REQ-357), Discover drops a use case whose driver or measure holds one distinct value (REQ-374); 52 unit tests pass on dev (earlier result q357, 744cdc83a). Missing: the live walk (never run). No code change needed.
Build: v1.6.2-rc.7 dry-run release from origin/dev f3d5c064c, built with wheels via pypi-proxy, leak scan 0 hits.
REQ-357 1440x900 BLOCKED not walked yet: installer run 1065527123954796 on my-aws (scratch App inspire-c98-q357n, catalog amr_ali_cat) still installing.
REQ-357 1280x800 BLOCKED not walked yet: same install.
Created and to delete before DONE (D-33): App inspire-c98-q357n, workspace folder c98q357n, schema in amr_ali_cat.
Next: when the install ends SUCCESS, load a table with one unitPrice per product (6 products), run Discover and a whole-data MVP build on the scratch App, check the App says the data fact (or reports/ranks the 6 products) at both viewports, screenshot REQ-357, delete the App.
Fixture: amr_ali_cat_02.c98_q357nr1_fx.sales_orders (3,333 rows, 6 products, one unitPrice each); to drop before DONE.
Install run 1065527123954796 my-aws SUCCESS; App inspire-c98-q357n RUNNING, url https://inspire-c98-q357n-7474654331476930.aws.databricksapps.com
Discover start walks, first try (runs 481920927336232 desktop, 1124108967098135 laptop): FAIL at W03 because the fixture had 1 table and the walk needs at least 2 readable (error line: --tables needs at least 2 tables that are readable ... got 1). Fix: second fixture table amr_ali_cat_02.c98_q357nr1_fx.products, granted to the App service principal and account users.
Second try submitted: desktop 864596522818872, laptop 814128386137660 (my-aws); results folders /Workspace/Users/amr.ali@databricks.com/walks/q357nr1b{desktop,laptop}_20261219T000710Z.
REQ-357 1440x900 BLOCKED not walked yet: Discover running (run 864596522818872), then whole-data MVP build still to do.
REQ-357 1280x800 BLOCKED not walked yet: Discover running (run 814128386137660), then whole-data MVP build still to do.
To delete before DONE (D-33): App inspire-c98-q357n, workspace folder c98q357n, schema amr_ali_cat.<install schema>, fixture schema amr_ali_cat_02.c98_q357nr1_fx, walk result folders under /Workspace/Users/amr.ali@databricks.com/walks/q357nr1*.
Time budget (2400s) was exceeded; stopping here.
q357nr2: Discover runs 864596522818872 (desktop) and 814128386137660 (laptop) SUCCESS on my-aws, all 12 rows PASS each; journey sessions desktop 1797638981410276880, laptop 1797638978412745088.
Review-phase walks (--wait) submitted: desktop run 88990043586890 (results /Workspace/Users/amr.ali@databricks.com/walks/q357nr2rev_20261219T003429Z), laptop run 91415707073168 (results .../q357nr2rev_20261219T003500Z).
REQ-357 1440x900 BLOCKED not walked yet: review walk running, whole-data MVP build still to do.
REQ-357 1280x800 BLOCKED not walked yet: review walk running, whole-data MVP build still to do.
To delete before DONE (D-33): App inspire-c98-q357n, workspace folder c98q357n, install schema in amr_ali_cat, fixture schema amr_ali_cat_02.c98_q357nr1_fx, walk folders under /Workspace/Users/amr.ali@databricks.com/walks/q357nr1* and q357nr2*.
WAITING 88990043586890,91415707073168 my-aws on SUCCESS: run mvp.mjs --session 1797638981410276880 --vp desktop and --session 1797638978412745088 --vp laptop (whole-data build, submit via submit_walk.py with -- before args, never wait over 5 min), screenshots named REQ-357, record rows, then delete the App, fixture schema and folders
