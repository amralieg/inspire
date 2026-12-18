# wkx5 result (live walk of REQ-248, 253, 346, 418, 421, 426, 484, 800 on my-aws)
Build: origin/dev e5168e3f0, release v1.6.2-rc.51 built locally (release.py build, shared assets tar), not published to GitHub.
App: scratch App inspire-c98-wkx5 on my-aws, https://inspire-c98-wkx5-7474654331476930.aws.databricksapps.com, installed through the workspace installer (run 447226693173974, SUCCESS, 373 s). No App of that name existed before, so no job of its service principal was running.
INSTALL PASS probe run 822801305099705: /api/defaults 200, agentVersion v1.6.2, envSkipsSetupWizard true (autoSetup true); served assets index-D7awpZvy.js + index-BHxzpTyg.css equal the built frontend/dist/index.html; deployed server.js equals the built server.js.
Installer warnings (my own grant attempts refused, quoted): "system.ai.claude-haiku-5-5: EXECUTE not granted (403: the signed-in principal does not have MANAGE on the Model Service)" (same for 42 more system.ai models); "refused to create the catalog inspire_lakebase: 403 PERMISSION_DENIED, no CREATE CATALOG on the metastore".
Fixtures: two neutral tables (orders 5000 rows, support_cases 4000 rows) in a scratch schema, USE SCHEMA + SELECT granted.
JOURNEY PASS run 976395847257781 (SUCCESS): J01, J02, W01..W09, M01 all PASS at 1440x900 only, 0 console errors, 0 page errors, 0 4xx/5xx; discovery session 1797565910818176203 launched, discovery job run 613293897072996 RUNNING (1% at 2m).
REQ-248 BLOCKED not a screen: the row is a backend/UI test-suite red; its proof is the full suite on serverless (coordinator CI), not a live walk. Not run here.
REQ-253 BLOCKED not a screen: Python suite reds; proof is the serverless suite run. Not run here.
REQ-421 BLOCKED not a screen: v120 guard test file; proof is the serverless suite run. Not run here.
REQ-426 BLOCKED not a screen: App shell suite reds; proof is the serverless suite run. Not run here.
REQ-346 BLOCKED-PENDING needs a finished discovery run, then a Build MVP walk (mvp.mjs --session 1797565910818176203 --vp desktop, then laptop). Not walked.
REQ-484 BLOCKED-PENDING same MVP build, then read value per case and the per-user counter. Not walked.
REQ-418 BLOCKED-PENDING build wizard identity step (hidden without row filters or column masks) and Add/Remove/Vibe Advanced per-user; needs the discovery session. Not walked.
REQ-800 BLOCKED-PENDING lifecycle.mjs is a 90-minute lane, over this budget; not submitted.
Not worked: Medium and below. Model EXECUTE grants on system.ai were refused (see above); whether the App SP can still call models shows when discovery advances.
Created and still to delete (D-33) once the walks end: App inspire-c98-wkx5, schemas _inspire in the install catalog and the fixture schema c98_wkx5_fx, workspace folders inspire-install-c98-wkx5 and walks_wkx5, the shared install folders. Nothing deleted yet; no job, dashboard, alert or Genie space created by me.
Discovery run 613293897072996 SUCCESS (my-aws). MVP walks submitted from branch scratch/c98_wkx5r1: desktop run 881948207559213 (results /Workspace/Users/amr.ali@databricks.com/walks_wkx5/wkx5r1mvpdesktop_20261218T042611Z), laptop run 957995825904519 (results .../wkx5r1mvplaptop_20261218T042627Z), session 1797565910818176203.
WAITING 881948207559213,957995825904519 my-aws fetch both results folders (databricks workspace export-dir), write REQ-346/REQ-484 rows, then submit the REQ-418 wizard walk (journey.mjs --phase start, identity step) after the 2 MVP runs end, then D-33 delete App inspire-c98-wkx5, schemas, folders listed above
