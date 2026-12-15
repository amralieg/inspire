# walkexport404b (C66-DOCS-EXPORT404)
Root cause of the missing App: run 980417900878424 (SUCCESS) deployed the default App name inspire-ai, because the installer reads its test settings only from `inspire_installer_test.json` and the folder held `settings.json` (ignored). Fixed by importing the file under the right name; the mistaken App inspire-ai (created by that run) was deleted (D-33).
R01 install FAIL run 980417900878424 deployed inspire-ai, not inspire-c89-walkexport404 (settings file misnamed); not a product defect
R02 install PENDING re-install run 371605526976302 (my-aws, task run id from jobs submit) still RUNNING after 5 min; App inspire-c89-walkexport404 exists, app_status UNAVAILABLE (still deploying)
Scratch to clean (D-33): app inspire-c89-walkexport404, schema amr_ali_cat.c89_walkexport404_tmp, workspace folder inspire-install-c89-walkexport404, docs/runs of the 2 Discovers (app inspire-ai already deleted).
Next when TERMINATED: confirm no App-SP job running, defaults endpoint skips wizard, asset hash = build, run Discover twice (same small neutral business), export xlsx+pdf for both runs at 1440x900 and 1280x800 (walkdocsexport404.mjs via submit_walk.py, --base /Workspace/...).
WAITING 371605526976302 install finish, then walk
