# wb26 result (REQ-589, REQ-593, REQ-593b, REQ-593d, REQ-594i, REQ-595b)

Build under walk: origin/dev d3e8b1a94487a7c084ab7a1d4124d9da25f9fdbc, dry-run release v1.6.2-rc.9 (leak scan 0 hits, nothing published), scratch App inspire-c98-wb26 on my-gcp.
Setup notes for the continuing session: wheels via build_via_proxy.py, rc_release.py run with app_dir and agent_dir both the repo root (not app/), tag must be vN.N.N-rc.N (v1.6.2-rc.9); drive_install.py needs a Python with databricks-sdk (a venv), and work/<tag> must point at the dry-run output folder. Builder results read: 589, 593, 593b are umbrella/superseded rows (builders ended DUPLICATE, no own acceptance check); 593d, 594i, 595b carry live acceptance checks.

Rows not yet walked (install running): installer run 329587984633282 on my-gcp.

WAITING 329587984633282 my-gcp when the installer run is SUCCESS, read the App URL from the run output, check no job of the App service principal runs, then walk REQ-593d (discover as person, build run-as), REQ-594i and REQ-595b (needs a finished discovery and an MVP build) at 1440x900 and 1280x800.
