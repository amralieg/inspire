# genapp_lifecycle (REQ-800)

Lifecycle walk for a generated App: install, run, goal checks, vibe add-feature, re-check, uninstall, leftover scan
(App, jobs, pipelines, warehouses, active runs). `lifecycle.py` is pure Python; every live call sits behind one injected client.

Coordinator run (builders never touch Databricks):
1. Write a client class with `do(step, app, job_ids)` (calls the install/run/goal/vibe/uninstall paths on the target
   workspace, returns `{"ok": bool}`) and `list_objects(app, job_ids)` (Apps, jobs, pipelines, warehouses, job runs as dicts).
2. On serverless: `import lifecycle; print(lifecycle.walk("<app name>", [<job ids>], Client()))`.
   `passed` is true only if every step is ok and `leftovers` is empty.
3. Unit test (offline): `python3 -m unittest test_plan` in this directory.
