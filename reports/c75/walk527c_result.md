# walk527c (REQ-527, REQ-543, REQ-1228) profile my-gcp
BUILD origin/dev b71a83a17 (v1.6.2), packaged locally with app/installer/release.py (npm via the internal proxy; the assets tar is the previous build with the app_shell notebook asset replaced by this commit's pinned build, release folder check: 0 failures). Walk script walk527.mjs taken unchanged from origin/scratch/c82_walk527b.
SETUP scratch App inspire-c82-walk527 did not exist before, so no job of its service principal was running. Install folder /Workspace/Users/<me>/inspire-install-c82-walk527 (offline installer, local_files=1, assets tar copied from a scratch volume by serverless run 499916307588451 SUCCESS). Installer run 1008281016837538 submitted (serverless env 4), still RUNNING after 5 min.
R01 WAITING install of inspire-c82-walk527 (run 1008281016837538); then prove the defaults endpoint skips the wizard
R02 BLOCKED generate a fresh App via Implement and GET /api/app 200: needs R01
R03 BLOCKED walk527.mjs 1440x900 and 1280x800: needs R02
CREATED (D-33, keep until DONE): App inspire-c82-walk527 (when the install ends), workspace folder inspire-install-c82-walk527, UC schema amrali_cat.c82_walk527_tmp with volume rel (holds the 358 MB assets tar), job runs 499916307588451 and 1008281016837538.
NOT WORKED ON: Implement run, walk527.mjs, product code. Nothing on my-uae or my-aws.
WAITING 1008281016837538 when TERMINATED SUCCESS: GET <app url>/api/setup/defaults (wizard skipped), then drive Discover on samples.tpch tables and Implement to a generated App, check GET /api/app 200, run walk527.mjs via submit_walk.py with --base /Workspace/..., then delete the App, folder, volume and schema
