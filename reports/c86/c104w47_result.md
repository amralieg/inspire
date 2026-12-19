# c104w47 result (REQ-756, REQ-758, REQ-764, REQ-765)
Branch scratch/c98_c104w47 from origin/dev 01c6a9641. Install of the dry-run build in progress.
REQ-764 PENDING already on origin/dev (24e351d04, 90e09bbff, bef8cdba1; MatchMonitorBoxes.jsx); live walk not yet run
REQ-765 PENDING already on origin/dev (d4c6cff3e, 3971d1b2e, 612238916, af2472ed9; InspireScoreBadge.jsx); live walk not yet run
REQ-758 PENDING four least-privilege service principals created on the scratch workspace (inspire_persona_installer, _runner, _creator, _viewer; workspace-access only); the persona list is not defined in the repo, so it is derived from REQ-597
REQ-756 PENDING
Build: dry-run of origin/dev 01c6a9641 plus walk script commit, tag v1.6.2-rc.9-dry; scratch App inspire-c98-c104w47 on my-gcp; settings ~/rcset_c104w47.json; work ~/c98w/c104w47 (Arclet inspire-w10).
Data: amrali_wwi on my-gcp holds only the _inspire schema (no business tables), so the walk uses the existing c98_wk8_data.fixture tables (customers, orders, order_items, payments, products); persona SPs in it/sps.txt.
REQ-756 FAIL not delivered: needs two measured benchmark agent runs (App-side classifier vs one big context); none run in this session
WAITING 246992103065975 my-gcp when the installer run ends: check it/installer_out.txt (setup wizard skipped via the defaults endpoint), get the App URL (databricks apps get inspire-c98-c104w47 --profile my-gcp), then python3 app/scripts/live_walk/submit_walk.py --profile my-gcp --app <URL> --base /Workspace/Users/amr.ali@databricks.com/walks walk764765.mjs c104w47 -- --phase start --tables c98_wk8_data.fixture.orders,c98_wk8_data.fixture.customers,c98_wk8_data.fixture.products,c98_wk8_data.fixture.payments,c98_wk8_data.fixture.order_items (grant App SP and walk SP SELECT if the Data step shows no checkbox), then --phase review --session <id>, then D-33 cleanup of the App and jobs
