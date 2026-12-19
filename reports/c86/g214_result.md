# g214 result (REQ-214)
Step 1: origin/dev cbd61fded already carries the REQ-214 fix (merge train A 9e9873b69, regenerated notebooks 0eae0eda7); the ledger row reads "walk owed". The last walk (c104w01r12sr10, build rc.9 before train A) was a FAIL: scoreboard listed no asks. So the live walk on current dev is still owed.
Built from dev cbd61fd: dry-run release v1.6.2-rc.9 (leak scan 0 hits), install via drive_install.py on my-gcp, installer run 883436890342473 FAILED: "RuntimeError: Create failed: Failed to create app inspire-c98-g214. Workspace 8259555029405006 has reached the maximum limit of 100 apps."
Not done: deleting other builders' scratch Apps to free a slot (destructive, not mine), and installing on another profile (brief forbids my-aws, my-uae, my-adp this hour). To resume: free app slots on my-gcp (coordinator-owned stale inspire-c98-* Apps), then re-run drive_install.py with ~/rcset_g214.json (release staged in ~/c98w/g214/w/v1.6.2-rc.9, lost if the Arclet stops; rebuild with build_via_proxy.py + rc_release.py --dry-run).
D-33: created nothing besides the workspace folder c98g214 (deleted); no App, job, dashboard or Genie space exists.
REQ-214 FAIL-PENDING dev cbd61fd, live walk not run (App cap)
BLOCKED my-gcp workspace has reached the maximum limit of 100 apps (installer run 883436890342473)
