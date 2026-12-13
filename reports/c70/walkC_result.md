# walkC result (dev 8674b5d57f919880271771457a8655f148db9019, built as v1.6.2-rc.9 test release, installed through the workspace installer in schema mode on my-adp)
App: inspire-walk-c70, https://inspire-walk-c70-7405617889454112.12.azure.databricksapps.com, install run 115740403053260 (SUCCESS), deployment 01f1f748d432152583e0b493237764cb SUCCEEDED, app state RUNNING.
Install: INSPIRE_SCHEMA=<catalog>.inspire_walk_c70, may-read pick = the install catalog.
Note: a first install by mistake used the clone's main branch; its results were discarded and everything below is from the dev rebuild.
Note: the dev build needed the rc.6 wheel assets plus 4 notebook assets regenerated from dev pins (app_shell, fx_averages, prompts, result_history).

C66-INST-NODEPLOY PASS installer run 115740403053260 SUCCESS and the App has an active SUCCEEDED deployment 01f1f748d432152583e0b493237764cb; fix d9bdd66d9
C66-INST-SCHEMA-NOREAD PASS schema-mode install: App SP has CAN_READ on the notebook folder (workspace permissions API) and on the assets folder; installer log prints both CAN_READ lines; fix a2d27e78a
C69-INST-SCHEMA-SAMECAT PASS may-read pick equal to install catalog: SP holds SELECT, USE_SCHEMA, READ_METADATA, READ_VOLUME, BROWSE, USE_CATALOG on it (UC grants API); installer prints "Read access: <catalog> ok"; fix f1dfda14e
C65-RUNLAUNCH-SYNC BLOCKED needs an authenticated call to the App (POST /api/run, /again); fix 98483c0e1 on dev, not walked
C67-START-SYNC-ROUTES BLOCKED same; fix e9ec039a7, 028266eea on dev, not walked
C69-DOUBLE-LAUNCH BLOCKED same; fix c6000e074 on dev, not walked
C65-CAND-MERGE BLOCKED needs a Discover run on the App; fix 08e6c3bdd on dev, not walked
C69-SNAPSHOT-COLS BLOCKED needs a Discover run; fix 1f69b8337 on dev, not walked
C67-MVP-BUILD-FAIL BLOCKED needs an MVP build in the App; fix 4a3cdf37b on dev, not walked
REQ-070 BLOCKED ledger row is BUILDING (dev-green CI); not a live-walk row, no CI evidence gathered here

Cause of BLOCKED: the App only answers signed-in browser or OAuth calls. I did not mint or pass a bearer token (policy: ask first). Also not done: served-asset hash, 1440x900 and 1280x800 screenshots.
Left in place: App inspire-walk-c70 (running, no jobs), schema walk_c70_stage with a volume holding the assets tar, workspace folders inspire-walk-c70-install and inspire-walk-c70-copy. Manual step I took: GRANT CREATE SCHEMA on the install catalog to the App SP (the installer stopped loudly asking for it).

BLOCKED needs a signed-in session or an allowed token for the App URL
