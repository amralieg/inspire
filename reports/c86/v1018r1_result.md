# v1018 result (REQ-1018)

Note: the ledger row REQ-1018 is a lapsed coordination ask (see 5a0cd380d); the gap named in the brief (Copy clipboard text, scrollable statement box in the Permission Required dialog) is the REQ-300 behaviour, walked by app/scripts/live_walk/walk300_408.mjs.
Build: dry-run release v1.6.2-rc.9 of origin/dev 56d14ea0e (nothing published). Profile my-gcp, scratch App inspire-c98-v1018, catalog c98_wk8_inst, workspace folder c98v1018.
Created (D-33, delete before DONE): App inspire-c98-v1018; workspace folder c98v1018; /Workspace/Shared/inspire-ai/apps/inspire-c98-v1018; the installer schema in the install catalog; a fixture schema and walk folders still to come.
Installer run 270125068451554 submitted on my-gcp.
Not yet done: the walk, screenshots, cleanup.
Run 270125068451554 (my-gcp) FAILED, infrastructure: task installer, inspire_setup.py:1473 step_create_app_and_find_sp: "RuntimeError: Create failed: Failed to create app inspire-c98-v1018. Workspace 8259555029405006 has reached the maximum limit of 100 apps." No product code at fault.
Resubmit on another profile checked (read-only app counts): my-aws 100/100 apps, my-gcp 100/100, my-uae 99/100 (brief forbids my-uae; Governor 18 calls it light), my-adp barred. The apps filling the quota belong to other builders, so none were deleted.
Created by this builder: nothing remains (the App was never created; uploaded folder c98v1018 on my-gcp is still to be deleted by owned cleanup).
REQ-1018 BLOCKED no app slot on my-gcp or my-aws; walk not run; no screenshots
BLOCKED no app slot on allowed profiles (my-gcp 100/100, my-aws 100/100); coordinator: free app slots by deleting finished scratch Apps (D-33) or approve my-uae (99/100), then restart v1018r1
