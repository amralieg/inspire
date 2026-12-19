# v443 result (REQ-443, Copy button clipboard text and scrollable statement box in the permission dialog)
Branch scratch/c98_v443 from origin/dev 56d14ea0e. No code change.
Build: dry-run release v1.6.2-rc.9 from dev 56d14ea0e (wheels via the internal proxy, leak scan 0 hits), uploaded and joined with sha256 verified on both profiles.
Walk scripts identified for the gap: app/scripts/live_walk/walk300_408.mjs (clipboard text after Copy, statement box overflow) and walkwkui546.mjs (scrollable request list). Not run: no App could be installed.
REQ-443 BLOCKED dev 56d14ea0e v1.6.2-rc.9 installer runs my-gcp 896476508036793, my-aws 278887721275468: installer task failed at step_create_app_and_find_sp with "RuntimeError: Create failed: Failed to create app inspire-c98-v443. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (my-gcp) and the same message for "Workspace 7474654331476930" (my-aws). Nothing clicked, no screenshots.
Not tried: my-uae and my-adp (barred by the brief); deleting other Apps to free a slot (destructive, Apps not created by this session).
D-33 cleanup done: workspace folder c98v443 deleted on my-gcp and my-aws; App inspire-c98-v443 was never created on either; no jobs, alerts, dashboards or Genie spaces created. The two failed installer job runs remain as run history.
Next step for whoever clears it: free App slots on my-gcp or my-aws (the owner deletes Apps he no longer needs), then rerun: build files are rebuilt with app/agent/release/rc_release.py --dry-run, install with drive_install.py, walk with submit_walk.py walk300_408.mjs and walkwkui546.mjs at 1440x900 and 1280x800.
BLOCKED both allowed profiles refuse App creation: workspace limit of 100 Apps reached (my-gcp run 896476508036793, my-aws run 278887721275468)
