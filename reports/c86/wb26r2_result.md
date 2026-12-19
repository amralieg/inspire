# wb26r2 result (continues wb26r1)


Build under walk: origin/dev d3e8b1a94487a7c084ab7a1d4124d9da25f9fdbc, dry-run release v1.6.2-rc.9 (leak scan 0 hits, nothing published), scratch App inspire-c98-wb26 on my-gcp.
Setup notes for the continuing session: wheels via build_via_proxy.py, rc_release.py run with app_dir and agent_dir both the repo root (not app/), tag must be vN.N.N-rc.N (v1.6.2-rc.9); drive_install.py needs a Python with databricks-sdk (a venv), and work/<tag> must point at the dry-run output folder. Builder results read: 589, 593, 593b are umbrella/superseded rows (builders ended DUPLICATE, no own acceptance check); 593d, 594i, 595b carry live acceptance checks.

Rows not yet walked (install running): installer run 329587984633282 on my-gcp.


wb26r1 notes: run 329587984633282 (my-gcp) FAILED with INTERNAL_ERROR; root cause (task output): RuntimeError 'Failed to create app inspire-c98-wb26. Workspace has reached the maximum limit of 100 apps.' at inspire_setup.py:1473 step_create_app_and_find_sp. Infrastructure quota, not a product failure. Resubmitted once on my-aws (scratch App inspire-c98-wb26r1, same dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94).
Rows REQ-589, REQ-593, REQ-593b: umbrella/superseded (builders ended DUPLICATE, no own acceptance check); not walkable on their own.


wb26r2 notes: run 558110460089393 (my-aws) FAILED with INTERNAL_ERROR; root cause (task 412731715148300 output): RuntimeError 'Failed to create app inspire-c98-wb26r1. Workspace has reached the maximum limit of 100 apps.' (same infrastructure quota as the my-gcp run; my-gcp has 100 apps, my-aws 98). Not a product failure. Rebuilding dry-run v1.6.2-rc.9 and installing once on my-uae (80 apps), scratch App inspire-c98-wb26r2.
wb26r2: installer resubmitted once on my-uae (my-gcp 100 apps, my-aws 98 apps; dry-run v1.6.2-rc.9 of d3e8b1a, scratch App inspire-c98-wb26r2, catalog inspire_walk_uae2, folder /Users/amr.ali@databricks.com/c98wb26r2). Serverless CI hold respected: no node suite submitted. D-33 cleanup pending: App inspire-c98-wb26r2, workspace folder c98wb26r2, schema from the install, job runs.

WAITING 328320746413069 my-uae when the installer run is SUCCESS, read the App URL from the run output, check no job of the App service principal runs, then walk REQ-593d (discover as person, build run-as), REQ-594i and REQ-595b (needs a finished discovery and an MVP build) at 1440x900 and 1280x800; delete App inspire-c98-wb26r2, folder c98wb26r2 and schema after (D-33); settings ~/rcset_wb26r2.json (work dir may be gone: rebuild per ~/inspire_kit/README.txt if needed)
