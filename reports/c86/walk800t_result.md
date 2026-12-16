# walk800t (REQ-800 lifecycle walk), my-adp
Build: release v1.6.2-rc.10 built locally from origin/dev 58ca0ed47 (zip + assets tar + manifest + installer, release.py build, 209 assets); zip sha256 matches the manifest after the .bin copy on serverless.
L01 PASS install run 350516487613753 SUCCESS (my-adp, dev 58ca0ed47, v1.6.2-rc.10); walk800 install run 981216143021975 SUCCESS: App https://inspire-c93-walk800t-7405617889454112.12.azure.databricksapps.com RUNNING, deployment SUCCEEDED; served index-ByUItPuY.js is in the built zip; envSkipsSetupWizard true, Get Started visible, no console errors or 4xx/5xx at 1440x900 and 1280x800; shots reports/c86/walk800t_shots/L01_install_{desktop,laptop}.png
L02 BLOCKED needs L01
L03 BLOCKED needs L02 (finished Discover session)
L04 BLOCKED needs L03
Created (D-33, delete at the end): App inspire-c93-walk800t and its jobs/service principal; workspace folder /Users/amr.ali@databricks.com/inspire-install-c93-walk800t; schemas amrali_semunity.c93_walk800t and amrali_semunity.c93_walk800t_tmp (volume rel); walks/ folders to come.
Created more (D-33): schema amrali_semunity.c93_walk800t_fx (4 fixture tables), folder walks/w800t_*, state folder walks/w800t_state; grants on my schemas only (App SP already had catalog grants from the installer)
WAITING 520360643225237 goals phase (journey start, results /Workspace/Users/amr.ali@databricks.com/walks/w800t_goals_20261216T045259Z); then read session id, vibe, uninstall
