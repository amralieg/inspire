REQ-048 BLOCKED not walked: no installed build; time budget exhausted before install (row is 30M-row scheduled run, ledger says not walkable D-NO30M)
REQ-101 BLOCKED not walked: no installed build; time budget exhausted
REQ-130 BLOCKED not walked: no installed build; time budget exhausted
REQ-133 BLOCKED not walked: no installed build; time budget exhausted
REQ-152 BLOCKED not walked: no installed build; time budget exhausted
Progress: origin/dev c0272a693 cloned and branched; assets built via proxy (tar sha256 dc60687d...); rc_release --dry-run of tag v1.6.3-rc.0 failed: "tag v1.6.3-rc.0 does not name the version the agent in inspire-app.zip carries, v1.6.2". Settings file ~/rcset_c104w00.json (profile my-gcp, catalog c98_wk8_inst, app inspire-c98-c104w00) exists.
Left: rerun rc_release with tag v1.6.2-rc.<n> (--assets out/assets --dry-run), set profile to my-adp or my-aws (Governor 17: no new my-gcp runs until REQ-1471), pick a writable existing catalog there, drive_install, walk 5 rows at 1440x900 and 1280x800, D-33 cleanup. Created so far: no Apps, jobs or catalogs.
BLOCKED time budget exceeded before install; rebuild with tag v1.6.2-rc.N and install on my-adp/my-aws
