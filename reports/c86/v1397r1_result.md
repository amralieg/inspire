# v1397r1 result (REQ-1397)
Carried from v1397: build v1.6.2-rc.7 from origin/dev 56d14ea0e, scratch App inspire-c98-v1397 on my-gcp; walk plan: Copy button clipboard text and scrollable statement box (data-permission-box, max-h-56 overflow-y-auto) of the permission dialog at 1440x900 and 1280x800.
Run 893651030140511 (my-gcp): installer task FAILED. Root cause (task output): "RuntimeError: Create failed: Failed to create app inspire-c98-v1397. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Infrastructure quota, not a product failure.
Resubmit on another profile: my-aws has 100 apps (49 inspire-c98-*), my-gcp 100 (58 inspire-c98-*), my-uae 100 (40 inspire-c98-*). No profile can create a new App; the brief forbids my-uae and my-adp. Freeing a slot means deleting Apps this builder did not create (destructive, skipped).
REQ-1397 BLOCKED no walk done: every my-* profile is at the 100-App workspace limit. Next step for the coordinator: delete finished inspire-c98-* scratch Apps on my-gcp or my-aws (or name which ones I may delete), then resume with drive_install.py for inspire-c98-v1397.
Created by this builder: nothing (no App, job, alert, dashboard or Genie space), so D-33 has nothing to delete.
BLOCKED App limit: "Workspace 8259555029405006 has reached the maximum limit of 100 apps" on my-gcp, my-aws and my-uae
