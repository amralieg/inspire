# v257 (REQ-257) live walk on my-gcp

Build: dry-run release v1.6.2-rc.9 of origin/dev cbd61fded (rc_release.py --dry-run, leak scan 0 hits, nothing published); assets tar sha256 1165374c84c0. App inspire-c98-v257, catalog c98_wk8_inst (existing), warehouse 2023d0a3a188bd24, workspace folder c98v257.
Installer run 463309309052741 submitted 13:09:40Z.
Created (D-33 cleanup owed): App inspire-c98-v257, installer run 463309309052741, workspace folder c98v257 (release files).
Acceptance check from the ledger row, walked on a built entity-matching MVP: row Unmerge in the Merge tab, per-record owner clear (Unassign), per-row Done then Reopen, list refresh right after merge/unmerge, "Data refreshed" and "App published" shown separately. Merge must be chosen via the Merge choice (more menu data-choice=merge), not row Accept (Accept writes ACCEPTED, per g257).

REQ-257 BLOCKED not walked yet: waiting for the install, then discovery and an entity-matching MVP build.
WAITING 463309309052741 my-gcp when the installer run ends SUCCESS, get the App URL (databricks apps get inspire-c98-v257), check served asset hash, run journey.mjs start then mvp.mjs for an entity-matching use case, then a REQ-257 MVP walk at 1440x900 and 1280x800
