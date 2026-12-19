REQ-130 BLOCKED not walked live: budget exhausted before install. Earlier builder q130n found it superseded by REQ-134 (no code change, no commits on dev mention REQ-130).
REQ-141 BLOCKED not walked live. Code on origin/dev (commits bce49b79e, 8f1c844fb, test of radio alignment and no right-side void at 1280x800). No code change by this session.
REQ-152 BLOCKED not walked live. Code on origin/dev (cbcce4d42, dc6e2439b); earlier builder q152n: appWithoutGenie.test.mjs 3/3 pass. No code change by this session.
REQ-171 BLOCKED not walked live. Code on origin/dev (5b8940fd1, da9fc79e9, 210a81726). No code change by this session.
Lines added/removed: src 0/0, tests 0/0.
Done so far: wheel/assets build via proxy succeeded (out/inspire-assets.tar, exit 0); fixture schema amrali_wwi.c98_c104w76_src with customers, products, orders, events created on my-gcp.
Not done: rc_release.py --dry-run, drive_install.py install, wizard-skip proof, Discover run, walks, screenshots.
Created and still to delete (D-33): schema amrali_wwi.c98_c104w76_src. No App created yet.
Settings: ~/rcset_c104w76.json (my-gcp, warehouse 2023d0a3a188bd24, App inspire-c98-c104w76). Work dir ~/c98w/c104w76/it on inspire-w11.
Next: run rc_release.py with --assets from the built output and --dry-run, then drive_install.py, then start Discover on the fixture schema.
c104w76r1 progress: assets rebuilt (inspire-assets.tar sha256 0666a24bb255), dry-run release v1.6.2-rc.7-dry built from b6c15015b (leak scan 0 hits), installer job submitted on my-gcp as run 386054623965069 for App inspire-c98-c104w76r1 (catalog amrali_wwi). Settings ~/rcset_c104w76r1.json, work dir ~/c98w/c104w76r1 on inspire-w10.
Created and still to delete (D-33): schema amrali_wwi.c98_c104w76_src, App inspire-c98-c104w76r1 (after install), workspace folder c98c104w76r1.
c104w76r2: run 386054623965069 FAILED on infrastructure (App compute STARTING over 5 min, installer RuntimeError); the App compute was ACTIVE afterwards. Resubmitted once on my-gcp (not another profile: the fixture schema lives in amrali_wwi on my-gcp, D-1 recorded) as installer run 881805516772097, same dry-run release v1.6.2-rc.7-dry, same App inspire-c98-c104w76r1. No code change.
WAITING 881805516772097 my-gcp when the installer run ends: check run output and that App inspire-c98-c104w76r1 is RUNNING, prove the setup wizard is skipped (defaults endpoint), start Discover on amrali_wwi.c98_c104w76_src, then walk REQ-130, REQ-141, REQ-152, REQ-171 at 1440x900 and 1280x800, D-33 cleanup (schema amrali_wwi.c98_c104w76_src, App inspire-c98-c104w76r1, workspace folder c98c104w76r1)
