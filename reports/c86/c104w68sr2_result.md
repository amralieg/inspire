# c104w68s result (REQ-762, REQ-766, REQ-768, REQ-769, REQ-770)

Branch scratch/c98_c104w68s, from origin/scratch/c98_c104w68 head 114b87f33 (carries the REQ-766 One by one window fix; nothing else new from this session, no src or test lines changed: src +0/-0, tests +0/-0).

Evidence so far (no row walked yet):
- Ledger: REQ-762 closed earlier as evidence-instead (a 4 Dec time-boxed directive, not walkable; recorded in earlier result commits). REQ-768 and REQ-770 have dev fixes (valueCasePlanLiveBasis, valueEdit fail-first, gr1StatBox); REQ-766 One by one fix is on this branch head. REQ-769 is the same ask as 768 (state Done).
- Dry-run release v1.6.2-rc.9-dry built from 114b87f33 (leak scan 0 hits); installed on scratch App inspire-c98-c104w68s on my-gcp, installer run 1020413212992624 submitted 00:36Z.
- Fixture: schema c98_c104w68s_src in the existing catalog amrali_wwi (my-gcp), tables customers 150, products 60, orders 200, events 200 rows, column comments set. No GRANT, no catalog created.
- Settings file (outside git): profile my-gcp, catalog amrali_wwi, scratch_app inspire-c98-c104w68s, workspace_folder c98c104w68s, dry-run leak_scan and net_wait as in the kit README, extra_leak_pattern ZZNOMATCHZZ, assets_cache set. Assets were built by build_via_proxy then the tar extracted before rc_release.py v1.6.2-rc.9 . . --dry-run.

Next steps (continuation): when run 1020413212992624 is SUCCESS: (1) prove the setup wizard is skipped on the installed App; (2) start one Discover run in the UI on schema c98_c104w68s_src, write WAITING <discover run id>; (3) walk each row at 1440x900 and 1280x800 (served asset hash, console errors, 4xx/5xx, screenshot <REQ>_<vp>.png); (4) D-33 cleanup: drop schema c98_c104w68s_src and delete App inspire-c98-c104w68s plus any job it created.

Created so far (D-33 list): schema amrali_wwi.c98_c104w68s_src (4 tables), App inspire-c98-c104w68s, workspace folder c98c104w68s.

SETUP-SKIP PASS build v1.6.2-rc.9-dry from 114b87f33, App inspire-c98-c104w68s (installer run 1020413212992624 SUCCESS), walk run 182013881058028 my-gcp: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, assets index-BWby2VSo.js / index-BHxzpTyg.css, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png.
DISCOVER-START run 183749916136581 my-gcp FAIL: walk W03_data red, "the App service principal cannot read amrali_wwi.c98_c104w68s_src" (run was against the first install, whose install catalog equalled the data catalog; J01, J02, W01, W02 PASS). Root cause: configuration, not product; c104w68sr1 reinstalled at 01:18Z with install catalog c98_inst1410g (installer run 401387027883289 SUCCESS), so the installer grants the data catalog. Resubmitted once on the reinstalled App (same profile, no infrastructure fault): run 133258646365856, results folder /Workspace/Users/amr.ali@databricks.com/walks_c104w68sr2/c104w68sr2disc_20261219T012722Z.
Created (D-33 list): schema amrali_wwi.c98_c104w68s_src, App inspire-c98-c104w68s, workspace folders c98c104w68s and walks_c104w68sr2, walk jobs.
WAITING 133258646365856 my-gcp Discover start walk on reinstalled App (schema c98_c104w68s_src); when it ends read its session id from results.json, then walk REQ-766/768/769/770 with walkwk768.mjs --session <id>, then D-33 cleanup (drop schema, delete App); if W03_data is red again record FAIL with the error line
