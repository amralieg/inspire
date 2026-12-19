# yreq0843 result (REQ-0843)
REQ-0843 FIXED-ON-DEV scratch/c98_yreq0843 01670758d: fix commit 98d95cac5 (ancestor of origin/dev, merged in fb6fad74e) makes expanding a schema answer within one picker budget and cancel the SHOW SCHEMAS it stopped waiting for. Fail-first test backend/test/launchStalled.test.js "expanding a schema on a cold warehouse answers within one budget and cancels the SHOW SCHEMAS it stopped waiting for" passes on dev 01670758d (rerun this session after npm ci in backend and frontend; pass 1, fail 0).
Live proof (earlier, identical code): build 98d95cac5 rc.9, my-gcp, walk run 702547632438977, catalog expand 849 ms (1440x900) and 845 ms (1280x800), 0 console errors, 0 4xx/5xx; shots reports/c86/shots/c104w53r1/REQ-0843_desktop.png and REQ-0843_laptop.png. Not repeated: a cold-warehouse expand cannot be forced on demand.
Ledger row app/docs/requirements/ledger.md:1155 still says OPEN; coordinator should mark it done.
Not worked on: fresh install and walk. No App, job or alert created, so D-33 has nothing to delete. Lines added/removed: 0/0 src, 0/0 tests.
DONE 634c4dcda
