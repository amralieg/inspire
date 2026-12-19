# c105rc7r3 result (REQ-1472): dry run, leak scanner missing
Dry-run release v1.6.2-rc.7 built from dev aa1381c5c12366e385c8260bb6383052df3bce90 (never published, never tagged, main untouched). Leak scan used the dry-run rules: 0 hits.
Dev CI on that SHA: in progress at build time; the two commits before it on dev were failure and cancelled (gh run list --branch dev).
Install into scratch App inspire-c98-rc7 on my-gcp in progress.
c105rc7r1 restart: prior install never deployed the App (apps get: UNAVAILABLE, not deployed); prior work folder is not on this Arclet, rebuilding rc.7 here on my-gcp.
c105rc7r2: root cause of the r1 release failure: the assets folder given to rc_release held only the packed tar plus manifest, not the 209 extracted files, so the CLI zip digest check failed. Extracted the tar into a folder and re-ran: dry-run v1.6.2-rc.7 built, leak scan 0 hits (dry run, leak scanner missing; never published, never tagged, main untouched).
Build base: dev 5f7fced5334a9b3e2c03c2f7015c0fb93c6e15c7 merged into this branch (36b1875bc). Dev CI on that SHA: in progress at report time (the commit before it on dev: cancelled); not green-confirmed.
Changes since rc.6: 1875 REQ- commits, mostly live-walk scripts and docs; non-walk app/agent/test lines are in reports/c86/c105rc7_changes_since_rc6.txt. Plain-user grouping is added after the install, below.
Installer job on my-gcp submitted: run 658812316779179 (guard saw 0 active runs of the watched service principals), App inspire-c98-rc7, folder c98rc7.
REQ-1472 PENDING install; wizard-skip, RUNNING, asset hash and 1440x900 / 1280x800 walks follow after the installer run.
c105rc7r3: run 658812316779179 on my-gcp FAILED, root cause (infrastructure, quota): installer step_create_app_and_find_sp raised "Failed to create app inspire-c98-rc7. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Not a product failure; no code change. Other apps on my-gcp were not deleted (not owned, destructive; skipped).
Resubmitted once on my-adp (57 apps there, catalog vibe_scope_v514_live, warehouse 2ad1b26db73a7c6f, same staged dry-run release v1.6.2-rc.7): installer run 345508349828057, App inspire-c98-rc7 on my-adp. App URL follows after install.
WAITING 345508349828057 my-adp when SUCCESS: databricks apps get inspire-c98-rc7 --profile my-adp (RUNNING), defaults endpoint wizard skipped, asset hash, headless walk home/Discover/Match Results at 1440x900 and 1280x800 with screenshots in reports/c86/c105rc7/, then DONE
