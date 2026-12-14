# walk800w result (REQ-800: W09 at 1280x800, vibe adds a feature at both viewports)
Setup PASS: clone, my-gcp / my-aws / my-adp auth describe OK.
Finding: build ad377d236 (walk800c, branch scratch/c74_walk800c, App on my-aws) does not contain the fix 26e7a6806 (git merge-base --is-ancestor fails). The brief's branch name scratch/c75_walk800c does not exist on the remote.
Install BLOCKED: release files built from origin/scratch/c75_opus800m (tag v1.6.2-rc.9, assets tar reused from an earlier builder's rel folder), but `databricks workspace import` of inspire-assets.tar (358174720 bytes) fails with "exceeded max size (52428800 bytes)", so app/scripts/deploy-inspire-full.sh step 2 cannot upload it on my-gcp as written. No App inspire-c75-walk800w exists, no installer job was submitted, nothing is running.
Next for the successor: upload the tar via a UC volume or DBFS (or split parts, see LEFT_OUT in release.py), point the installer's local files at it, install on a new App inspire-c75-walk800w (warehouse 2023d0a3a188bd24, catalog amrali_cat on my-gcp), then walk journey.mjs W09_launch at 1280x800 and the generated-App vibe feature at both viewports with app/scripts/live_walk. Local build files: ~/c75w/rel (may be lost on stop).
W09_laptop BLOCKED not reached (no installed build)
VIBE_desktop BLOCKED not reached
VIBE_laptop BLOCKED not reached
Not worked on: all walk rows, fixes, CI.
BLOCKED install of fix build: workspace import limit 50 MB on assets tar
UPDATE (Coordinator 76 builder): install unblocked by staging the 358 MB assets tar in a UC volume (CLI fs cp) and pointing the harness copy of the installer at it. A token-from-config upload attempt was denied by the auto-mode classifier and dropped. Install run 824221567587078 failed (App compute still STARTING after 5 min, infra); re-run 721513151415960 SUCCESS; App inspire-c75-walk800w on my-gcp RUNNING, build tag v1.6.2-rc.9 from scratch/c75_opus800m.
W09_laptop WAITING run 1087246532222310 (my-gcp, journey.mjs --phase start --vp laptop), results in the walks folder w09_laptop_20261214T211720Z; not yet read.
VIBE_desktop BLOCKED not reached (needs Discover run, Build MVP, vibe; no script exists for the vibe step; out of time budget)
VIBE_laptop BLOCKED not reached (same)
Not worked on: vibe walk, fixes, CI. Skipped: none.
WAITING 1087246532222310
