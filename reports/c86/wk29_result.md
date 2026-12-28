# wk29 (REQ-512b)
Base: origin/dev f45dcc13f (contains 4ca26f988, REQ-1481..1485 and REQ-1419). Dry-run release v1.6.2-rc.9 built from it (leak scan 0 hits, nothing published); installer job submitted onto existing App inspire-c98-wb90 on my-gcp: run 462746876015656 (started 19:36Z).
Walk plan once RUNNING: walk512b.mjs on Discover session 1797683900980526253 (exists on wb90), both viewports; compare the run total value with SQL.
WAITING 462746876015656 my-gcp when the installer run ends SUCCESS: databricks apps get inspire-c98-wb90 (RUNNING), record the served asset hash vs the build hash, then submit walk512b.mjs (submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/walks_wk29 ... wk29 -- --session 1797683900980526253) at 1440x900 and 1280x800
