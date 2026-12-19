# v257 (REQ-257) live walk on my-gcp

Build: dry-run release v1.6.2-rc.9 of origin/dev cbd61fded (rc_release.py --dry-run, leak scan 0 hits, nothing published); assets tar sha256 1165374c84c0. App inspire-c98-v257, catalog c98_wk8_inst (existing), warehouse 2023d0a3a188bd24, workspace folder c98v257.
Installer run 463309309052741 submitted 13:09:40Z.
Created (D-33 cleanup owed): App inspire-c98-v257, installer run 463309309052741, workspace folder c98v257 (release files).
Acceptance check from the ledger row, walked on a built entity-matching MVP: row Unmerge in the Merge tab, per-record owner clear (Unassign), per-row Done then Reopen, list refresh right after merge/unmerge, "Data refreshed" and "App published" shown separately. Merge must be chosen via the Merge choice (more menu data-choice=merge), not row Accept (Accept writes ACCEPTED, per g257).

REQ-257 BLOCKED not walked yet: waiting for the install, then discovery and an entity-matching MVP build.
REQ-257 BLOCKED not walked: installer run 463309309052741 (my-gcp) FAILED in step_create_app_and_find_sp: "RuntimeError: Create failed: Failed to create app inspire-c98-v257. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Infrastructure, not a product failure (no code change).
Resubmit on another profile checked: my-aws 100 apps (47 inspire-c98-*, 11 stopped), my-uae 100 apps (42 inspire-c98-*, 19 stopped), my-gcp 100 apps (58 inspire-c98-*, 5 stopped); my-adp excluded by Governor 18. No profile can create a new App.
Skipped (destructive, not mine): deleting other builders' stopped inspire-c98-* scratch Apps to free a slot. Needed: a coordinator-owned sweep of finished scratch Apps on one profile (my-uae has the most stopped), then re-run drive_install.py for inspire-c98-v257 and walk REQ-257 (Merge tab Unmerge, per-record Unassign, per-row Done/Reopen, list refresh after merge/unmerge, Data refreshed vs App published) at 1440x900 and 1280x800.
Created by this session needing D-33 cleanup: none (no App was created; installer workspace folder c98v257 from v257 remains).
Counts at 13:20Z by `databricks apps list`: my-aws 99, my-uae 97, my-gcp 99 (the earlier BLOCKED line counted 100; a slot existed on my-aws). Rebuilt the release (dry-run v1.6.2-rc.9 of origin/dev cbd61fded, leak scan 0 hits, assets tar sha256 1165374c84c0) and resubmitted once on my-aws.
REQ-257 BLOCKED not walked yet: installer run 491001964066868 (my-aws, scratch App inspire-c98-v257r1, catalog amr_ali_cat, warehouse 7c313dcbcd3119c1, workspace folder c98v257r1) submitted 13:24:11Z; first run 463309309052741 (my-gcp) failed on the 100-app limit.
Created, D-33 cleanup owed: App inspire-c98-v257r1 (my-aws), run 491001964066868, workspace folder c98v257r1; leftover workspace folder c98v257 on my-gcp.
WAITING 491001964066868 my-aws when the installer run ends SUCCESS, read the App URL (databricks apps get inspire-c98-v257r1 --profile my-aws), check the served asset hash, run journey.mjs start then mvp.mjs for an entity-matching use case, then walk REQ-257 at 1440x900 and 1280x800; settings ~/rcset_v257r1.json, repo and release under ~/c98w/v257r1 on inspire-w17
