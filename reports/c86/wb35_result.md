# wb35 result (REQ-461 REQ-462 REQ-463 REQ-464 REQ-465 REQ-466)

Build: dry-run release v1.6.2-rc.9-dry of origin/dev d3e8b1a94 (assets sha256 1165374c84c0), built on Arclet inspire-w18 with ~/inspire_kit.
Profile my-uae, catalog inspire_walk_uae2 (existing, none created), warehouse 0ece1cdc84e98661, scratch App inspire-c98-wb35, workspace folder /Users/amr.ali@databricks.com/c98wb35/v1.6.2-rc.9-dry.
Settings ~/rcset_wb35.json; work ~/c98w/wb35/it (lost if the Arclet stops: rebuild with the same steps; app_dir and agent_dir args of rc_release.py are the repo root, assets come from `tar -xf out/inspire-assets.tar -C assets`).
Installer run 282480314758058 submitted 08:33:49Z on my-uae.
Walk scripts already on dev: app/scripts/live_walk/walk461.mjs .. walk465.mjs (REQ-466 has no UI surface: its check is the CSV export, walk it via the a10 export test or journey_docs.mjs CSV step).
Created for D-33 cleanup: App inspire-c98-wb35, installer run 282480314758058 and its workspace folder, schema(s) the installer makes in inspire_walk_uae2.

WAITING 282480314758058 my-uae when it ends: check the run result and the App inspire-c98-wb35 is RUNNING, then submit walk461..walk465 with submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks, -- before walk args) at 1440x900 and 1280x800, compare the number with SQL, write each row line, D-33 cleanup, DONE
