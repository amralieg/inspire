# c105rc7 result (REQ-1472): dry run, leak scanner missing
Dry-run release v1.6.2-rc.7 built from dev aa1381c5c12366e385c8260bb6383052df3bce90 (never published, never tagged, main untouched). Leak scan used the dry-run rules: 0 hits.
Dev CI on that SHA: in progress at build time; the two commits before it on dev were failure and cancelled (gh run list --branch dev).
Install into scratch App inspire-c98-rc7 on my-gcp in progress.
c105rc7r1 restart: prior install never deployed the App (apps get: UNAVAILABLE, not deployed); prior work folder is not on this Arclet, rebuilding rc.7 here on my-gcp.
WAITING build my-gcp rebuild assets then rc_release --dry-run then drive_install
