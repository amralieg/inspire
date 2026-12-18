# c104w69 result (REQ-398, REQ-406, REQ-407, REQ-408, REQ-414)

Base origin/dev f3d5c064c. Profile my-gcp, scratch App inspire-c98-c104w69, fixture schema amrali_wwi.c98_c104w69_src (customers, products, orders, events).
Decision per row from history (no code change expected): REQ-398 on dev 5f2f9a239 + 4edb909e1 (work.test.mjs); REQ-406 on dev 389370b46, 93b964d54, 000b9d826; REQ-407 on dev (permissionDialog.test.mjs, one Copy button); REQ-408 dialog half superseded by REQ-518 (7ffcced90), RfA half on dev 8d2a3e097 (req408b); REQ-414 on dev 2b6f9fa3e.
Created (D-33): App inspire-c98-c104w69, schema amrali_wwi.c98_c104w69_src, workspace folder c98c104w69, any job the App creates.
Fixture: schema amrali_wwi.c98_c104w69_src created on my-gcp with customers (120 rows), products, orders, events, column comments.
WAITING build-and-install my-gcp on Arclet inspire-w12 the nohup script ~/c98w/c104w69/it/run2.sh builds the dry-run v1.6.2-rc.9 of this branch head and installs inspire-c98-c104w69 (log ~/c98w/c104w69/it/release.log then install.log, done.txt on finish); next: check install.log for SUCCESS, prove /api/defaults envSkipsSetupWizard true, start one Discover run on amrali_wwi.c98_c104w69_src, write WAITING <run id> my-gcp, then walk REQ-398/406/407/408/414 at 1440x900 and 1280x800, then D-33 cleanup
