# v649 REQ-649 (same steps after "let me choose" and "let Inspire find")
Base: origin/dev cbd61fded. Release v1.6.2-rc.8 built as a dry run (leak scan 0 hits) from dev; installer run 15017361353683 on my-gcp and 1016306592364900 on my-aws, both FAILED at step_create_app_and_find_sp.
Exact error (both): RuntimeError: Create failed: Failed to create app inspire-c98-v649. Workspace has reached the maximum limit of 100 apps.
App counts just after (databricks apps list): my-aws 100, my-gcp 100, my-uae 100 (my-adp is barred by the brief). Every slot holds another session's inspire-c98-* scratch App; deleting them is a destructive step on assets I do not own, so it is skipped and listed here.
Walk script ready for the install: app/scripts/live_walk/walk649.mjs (find path and choose path with the same catalog at both viewports; fails on any step order or DOM difference after the Data step). Not yet run; syntax checked only.
Cleanup (D-33): dropped the seed schema and tables I created, deleted my workspace folder; no App, job or space of mine exists.
Skipped destructive step: delete one or more stale inspire-c98-* scratch Apps on my-aws, my-gcp or my-uae to free a slot (needs the owner's approval).
REQ-649 BLOCKED no live walk: workspace App quota (100) full on my-aws, my-gcp, my-uae; install refused by the platform
BLOCKED App limit of 100 reached on my-aws, my-gcp and my-uae ("Failed to create app inspire-c98-v649"); free one slot by deleting a finished inspire-c98-* App, then re-run drive_install.py (tag v1.6.2-rc.8 is staged in work/) and walk649.mjs
