# g595a result (REQ-595a)
REQ-595a STATUS already on origin/dev 032ed6416: value sort (missing last) 3cf2a58aa, 8ff8bfcd2; phone Sort by select a861155d6, cf30261f7. Test frontend/test/req595Count.test.mjs: 8 pass, 0 fail (run locally). No new code; lines added/removed src 0/0, tests 0/0.
Build: dry-run release v1.6.2-rc.9-dry of origin/dev 032ed6416, leak scan 0 hits, nothing published, my-gcp, scratch App inspire-c98-g595a (catalog c98_wk8_inst).
Installer run 925546250429498 submitted on my-gcp. The earlier scratch App with a finished run (c104w99) no longer exists, so a finished Discover run is also needed for the walk (app/scripts/live_walk/walkc104w99.mjs --session <id>).
Created, to delete before DONE (D-33): App inspire-c98-g595a, workspace folder /Users/<me>/c98g595a/v1.6.2-rc.9-dry, Discover run and walk jobs.
Continuation g595ar1: installer run 925546250429498 on my-gcp FAILED (infrastructure): "Create failed: Failed to create app inspire-c98-g595a. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (my-uae also at 100 apps, my-aws at 99). Resubmitting once on my-aws as App inspire-c98-g595ar1 (catalog amr_ali_cat_02).
WAITING build-in-progress my-aws build dry-run release v1.6.2-rc.9-dry, submit installer, then launch Discover and walk
