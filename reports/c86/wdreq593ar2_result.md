REQ-593a WAITING dev 327664c63: dry-run build v1.6.2-rc.9-dry of origin/dev installed to scratch App inspire-c98-wdreq593a (my-gcp), installer run 492409321160547 submitted 08:01Z. Walk identity (secret scope inspire_walk) is a non-owner SP with no SELECT on the catalog, so the second-identity check is walkable.
Fixture (to delete, D-33): schema c98_wk8_inst.c98_wdreq593a_fx with orders_open (walk SP has SELECT) and payroll_restricted (no grant); folder /Users/<me>/c98wdreq593a; App inspire-c98-wdreq593a.
Walk plan: walk593refusal.mjs --catalog c98_wk8_inst --schema c98_wdreq593a_fx --unreadable c98_wk8_inst.c98_wdreq593a_fx.payroll_restricted --readable c98_wk8_inst.c98_wdreq593a_fx.orders_open at 1440x900 and 1280x800; compare row with SQL (SELECT grant check).
Not worked on: product code, ledger status.
Grants done 08:15Z: USE CATALOG c98_wk8_inst, USE SCHEMA, SELECT, READ_METADATA on c98_wk8_inst.c98_wdreq593a_fx to App SP 2605d547-4a42-4a0f-8592-e1b5bab7cf27. Installer run 492409321160547 SUCCESS, App RUNNING.
Walk run 197997933021055 (my-gcp) submitted 08:16Z, results folder /Workspace/Shared/c98wdreq593ar1/wdreq593ar1_20261219T081611Z.
REQ-593a run 197997933021055 FAIL was a fixture error, not product: walk SP e02e9294 holds catalog-level SELECT on c98_wk8_inst (inherits payroll_restricted), so Accessible was correct. Fixture moved to catalog c98_wdreq593ar2_cat.fx (walk SP and App SP: USE CATALOG, BROWSE, USE SCHEMA, SELECT on orders_open only). Walk resubmitted once on my-gcp.
D-33 to delete after the walk: App inspire-c98-wdreq593a, catalog c98_wdreq593ar2_cat (cascade), schema c98_wk8_inst.c98_wdreq593a_fx, folders /Users/<me>/c98wdreq593a, /Workspace/Shared/c98wdreq593ar1, /Workspace/Shared/c98wdreq593ar2.
Not worked on: product code, ledger status.
WAITING 3407686589525 my-gcp read results.json and shots in /Workspace/Shared/c98wdreq593ar2/wdreq593ar2_20261219T082411Z, write REQ-593a PASS|FAIL row, then D-33 delete everything listed above
