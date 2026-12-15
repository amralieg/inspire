# walk634p (REQ-634 R03/R04 dashboard UI walk), builder for Coordinator 81
Build: walk634o build (run 492755247849150 SUCCESS, my-gcp); installed build v1.6.2 (dev c7841cd1b plus scratch/c80_walk634q docs). App URL https://inspire-c80-walk634n-8259555029405006.gcp.databricksapps.com, served assets index-CJWa6a3o.js and index-DW2VG1eW.css.
INSTALL PASS App compute was already ACTIVE (apps get, my-gcp); App had no deployment, so no job of its service principal could run. Installer rerun 329841479484403 (serverless notebook job, my-gcp, same install folder as run 26356428670301) TERMINATED SUCCESS; App RUNNING, deployment "Traffic switched successfully".
WIZARD PASS probe run 950491544692455 (probe800.mjs): GET /api/defaults 200, envSkipsSetupWizard true, autoSetup true, route lands on /#/home. Results in workspace folder /Workspace/Users/amr.ali@databricks.com/c81_walk634p/probe_install_20261215T102238Z/probe.json.
R03 BLOCKED 1440x900: published dashboard 01f1f81f756410b9a63bfad22c52a8cf needs a signed-in workspace UI session. No browser renderer is connected to this session (browser_navigate: "no browser renderer is connected"), and the serverless walk principal only gets an App bearer token, which cannot create a workspace UI session (walk634q runs 1100574448347539 blank page, 166809319807696 Google sign-in page). Classification: environment limit, not a product defect and not a walk script fault. No screenshot exists.
R04 BLOCKED 1280x800: same cause.
Prepared: amr-asks.sh beside this folder opens the dashboard and lists the manual steps (R03/R04 screenshots, Region=East check 93 to 24).
Not worked on: product code, R01/R02, my-uae, my-aws.
BLOCKED R03/R04 need an interactive signed-in browser; install and wizard-skip proven
