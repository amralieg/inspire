# wb60 result (dev d3e8b1a94, release v1.6.2-rc.7 dry-run, scratch App inspire-c98-wb60 on my-uae)

Builder results read for all six rows: five are NOT-WALKABLE by the builders' evidence (no app behaviour: legal doc, Drive deck, process rules, duplicate of REQ-563). Only REQ-AUD-12 (= REQ-594k effort-saved counts) has an on-page number to walk against SQL. No row is marked PASS until the walk runs.

Created for D-33 cleanup: App inspire-c98-wb60, installer run 489725735370692, workspace folder c98wb60, install schema in the settings catalog.

WAITING 489725735370692 my-uae when the installer run succeeds: grant the walk identity, run a Runs/Results walk of REQ-AUD-12 at 1440x900 and 1280x800, compare the page number with SQL, then verify the rule rows, record every row, delete the App, folder and schema

wb60r1 note: run 489725735370692 failed on my-uae by configuration, not product: the installer settings named a catalog the user neither owns nor can create schemas in (GRANT USE CATALOG / CREATE SCHEMA refused). Resubmitted on my-uae with a scratch catalog the user owns. Build recipe that worked: build_via_proxy.py, extract inspire-assets.tar into a folder, rc_release.py <tag> <repo root> <repo root> --assets <that folder> --app-sha d3e8b1a94 --agent-sha d3e8b1a94 --dry-run --work <tag>, settings need extra_leak_pattern "(?!x)x"; then drive_install.py. Release v1.6.2-rc.7 dry-run from dev d3e8b1a94, leak scan 0 hits.
Created for D-33 cleanup: App inspire-c98-wb60, workspace folder c98wb60, install schema in the owned scratch catalog.

WAITING 521421750917188 my-uae when the installer run succeeds: rebuild nothing (release already uploaded); grant the walk identity, run a Runs/Results walk of REQ-AUD-12 at 1440x900 and 1280x800, compare the page number with SQL, then verify the rule rows, record every row, delete the App, folder and schema
