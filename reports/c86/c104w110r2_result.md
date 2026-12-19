# c104w110 result (REQ-BIG-01, REQ-E2E-01, REQ-UPG-01)
Base origin/dev aa1381c5c. Earlier results found: BIG-01 fix on dev (8242c1010, 96a185eaa; qbig01 result 74a05ec3c); UPG-01 settings walk PASS both viewports (qupg01r9, 5d4db5e6c) and fix on dev; E2E-01 B04, B05 PASS (qe2e01r5, cc9e26ed1), B01 FAIL (walker has no state for an already-built row), B06 FAIL (MVP built without Dashboard or Alert). Not redone.
Fixture (my-gcp, existing catalog amrali_wwi): schema c98_c104w110_src with customers, products, orders, events (60-200 rows, column comments).
Build: dry-run release v1.6.2-rc.9 of dev aa1381c5c in progress; install on scratch App inspire-c98-c104w110 pending.
Created for D-33 cleanup: schema amrali_wwi.c98_c104w110_src, App inspire-c98-c104w110 (not yet created), folders c98c104w110.
Not worked on: other REQ rows.
BIG-01 PASS/FAIL: not walked (needs a result above 25 MiB; no such dataset).
E2E-01 / UPG-01: not walked yet.
Continuation c104w110r1: rebuilding dry-run release on my-gcp (previous build left no run id); fixture schema verified present. Settings file ~/rcset_c104w110r1.json.
WAITING build-local my-gcp check it/rel.log then drive_install.py
Continuation c104w110r2: r1 build failed (infrastructure: assets/cli/databricks-cli-aarch64.zip missing from its work folder at the release build step). Resubmitted once in own folder on my-gcp (settings ~/rcset_c104w110r2.json, log c98w/c104w110r2/it/rel.log, started 01:11Z); wheels/assets built, release step running.
Created for D-33 cleanup: schema amrali_wwi.c98_c104w110_src, App inspire-c98-c104w110r2 (not yet created), folder c98c104w110r2.
WAITING build-local my-gcp check c98w/c104w110r2/it/rel.log (rel.done = finished, 'failed' = error; on failure read with Haiku, and if again the cli asset mismatch record FAIL with first file app/agent/release/rc_release.py copy_assets); then drive_install.py with INSPIRE_RC_SETTINGS=~/rcset_c104w110r2.json
