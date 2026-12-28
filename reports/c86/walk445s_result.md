# walk445s (REQ-445 redo of walk445r on my-adp: W03, Discover, Build MVP, R04 value vs SQL, R05 uninstall), branch scratch/c97_walk445s
BUILD: origin/dev bdf54958f, release v1.6.2 files reused from walk445r (inspire-app.zip sha256 9accc72a..., assets tar f3f4f128...; manifest sha matches)
CREATED (D-33 list, my-adp): App inspire-c97-walk445s (SP 58dfe289); schema vibe_dryrun_smoke_v2.c97_walk445s_stage (volume rel); schema vibe_dryrun_smoke_v2.c97_walk445s (5 neutral tables, USE SCHEMA+SELECT to account users); schema amrali_semunity.c97_walk445s_inspire; folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c97walk445s; runs cp 537537903123074 (SUCCESS), installer 1064625811459240
P1 install PASS: App https://inspire-c97-walk445s-7405617889454112.12.azure.databricksapps.com RUNNING (SP 58dfe289), installer run 1064625811459240 TERMINATED SUCCESS, no job of the App SP existed before the walk (App was new)
W03_data PASS 1280x800 (laptop, light) walk run 287812929550914 (journey.mjs --phase start): J01, J02, W01-W09, M01 all PASS, 0 console errors, 0 4xx/5xx; served asset index-ByUItPuY.js + index-DW2VG1eW.css = the built assets in the installed App zip (hash = build); shot reports/c86/walk445s_evidence/shots/W03_data_laptop_light.png; results in evidence/start_results.json
DISCOVER launched: session 1797478976901791638, Discover run 1070825262978542 (my-adp, tables vibe_dryrun_smoke_v2.c97_walk445s.*)
R04 BLOCKED not run yet: needs the Discover run to finish, then Build MVP (~30 min, walk445_mvp.mjs --phase build --session 1797478976901791638), then --phase post --value-sql with --warehouse 2ad1b26db73a7c6f
R05 BLOCKED not run yet: uninstall runs last on the built MVP (walk445_mvp.mjs R02 row, no --keep)
NOT WORKED ON: Build MVP, R04, R05, 1440x900 viewport; D-33 cleanup is pending until R05 (everything under CREATED stays live for the next step; Discover job also to delete)
WAITING 1070825262978542 when Discover is TERMINATED SUCCESS: submit walk445_mvp.mjs --phase build (--session 1797478976901791638 --vp laptop), then post and uninstall; then D-33 cleanup
DISCOVER run 1070825262978542 TERMINATED SUCCESS (coordinator message, 04:07Z)
R01 build walk submitted: run 259609400766403 (walk445_mvp.mjs --phase build --vp desktop; results folder /Workspace/Users/amr.ali@databricks.com/walks_c97walk445s/build445s_20261217T040815Z); the --out value OUT was my guess, check walk.log if the run fails fast
NOT WORKED ON: R04, R05 (both viewports), 1440x900 start walk; D-33 cleanup pending (all assets in CREATED still live, plus the Discover job)
WAITING 259609400766403 when the MVP build finishes (~30 min): run walk445_mvp.mjs --phase post --value-sql --warehouse 2ad1b26db73a7c6f, then uninstall (no --keep), then D-33 cleanup
