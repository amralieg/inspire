# c104w72 result (REQ-250, REQ-264)
Branch scratch/c98_c104w72 from origin/dev f3d5c064c. No source change: both rows are already on origin/dev.
- Code on dev: 63622dc3d (test: fx71_segment_companions_test.py) and 4ad5700d2 (agent: one companion-reads list for page, dashboard and alert; unwritten companions named), bundle regenerated in 79e5f634c. Earlier builders' ledger evidence: q250n on 4ce27ebf5, q264n on eb7b82fc7 (waiting merge and live walk).
- Lines added/removed: src 0/0, tests 0/0.
- Fixture: schema example_catalog.c98_c104w72_src with customers (150 rows), products (60), orders (200), events (180), column comments.
- Dry-run release v1.6.2-rc.9 of f3d5c064c built (leak scan 0 hits); installer run 1084903703772199 on my-gcp for scratch App inspire-c98-c104w72, still RUNNING at 1115s.
REQ-250 BLOCKED-PENDING live walk: needs installed build, then a finished segmentation run (Discover then Build MVP) on the fixture schema.
REQ-264 BLOCKED-PENDING live walk: same.
D-33 cleanup owed at the end: App inspire-c98-c104w72, schema example_catalog.c98_c104w72_src, workspace folder c98c104w72, any jobs.
Next: when run 1084903703772199 succeeds, check wizard skipped, start Discover on c98_c104w72_src via journey.mjs --phase start, write WAITING for the Discover run.
First installer run 1084903703772199 FAILED: App compute stayed STARTING for 5 min (platform start delay, not the build). Compute was ACTIVE afterwards; re-ran the install once more (same release): run 877849229961835.
WAITING 877849229961835 my-gcp when it succeeds: confirm App inspire-c98-c104w72 is up and the setup wizard is skipped, then journey.mjs --phase start --tables example_catalog.c98_c104w72_src.customers,orders,products,events and WAIT on that Discover run
