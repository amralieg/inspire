# walk445e (REQ-445 generated App goal part), builder for Coordinator 87, branch scratch/c86_walk445e
Ledger: REQ-445 row (ledger.md:869) is the owner's ask "not enough, you need to test app vibe of app, uninstall, genie in app, value generated, go deeper in test scenarios"; this walk covers the generated App goal part.
BUILD: origin/dev c048bab069d8 (contains 77e5c3ecc C72-GENAPP-NODECISION), release files built locally as tag v1.6.2-rc.9 (assets tar reused from cache, app zip 9385453 bytes), staged through a scratch volume and a serverless copy job (run 950141273597554 SUCCESS). Installer run 733136971363963 on my-aws, scratch App inspire-c87-walk445e, local_files=1, catalog amr_ali_cat schema _inspire_c87_walk445e.
No job of the App's service principal was running before the install (the App did not exist yet).
Installer run 733136971363963 FAILED (setting inspire_schema must be catalog.schema; settings fixed, no product change). Rerun 884114757664780 on my-aws still RUNNING after 5 min (App inspire-c87-walk445e already has a deployment from 21:27Z).
R01 install, wizard skipped, served asset hash: NOT RUN, waits on run 884114757664780
R02 MVP App built from a small scope (source tables amr_ali_cat.devwalk1_s000.customers, orders, invoices, leads, opportunities): NOT RUN
R03 record card decision action, no raw numbers: NOT RUN (1440x900 and 1280x800)
R04 spend counter moves after an action: NOT RUN
R05 goal reachable: NOT RUN
Walk scripts copied unchanged from origin/scratch/c80_walk445k into app/scripts/live_walk: walk445_mvp.mjs, walk445_parts.mjs, walk634_gen.mjs.
Created so far (D-33 cleanup list): App inspire-c87-walk445e; workspace folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c87-walk445e; schema amr_ali_cat.c87_walk445e_tmp (volume rel, 368 MB); schema amr_ali_cat._inspire_c87_walk445e (made by the installer). Nothing deleted yet. Catalog create failed (no storage root), so amr_ali_cat is used.
NOT WORKED ON: product code, the walk rows, my-uae, my-gcp.
WAITING 884114757664780 when TERMINATED SUCCESS: confirm no job of the App SP is running, probe defaults endpoint (wizard skipped) and served asset hash vs frontend/dist (index-*.js), then start Discover on the five tables, build one MVP, then walk445_mvp.mjs --phase post at both viewports via submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks, '--' before walk args), then cleanup
