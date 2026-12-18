# wkx5 result (live walk of REQ-248, 253, 346, 418, 421, 426, 484, 800 on my-aws)
Build: origin/dev e5168e3f0, release v1.6.2-rc.51 built locally (release.py build, shared assets tar), not published to GitHub.
App: scratch App inspire-c98-wkx5 on my-aws, https://inspire-c98-wkx5-7474654331476930.aws.databricksapps.com, installed through the workspace installer (run 447226693173974, SUCCESS, 373 s). No App of that name existed before, so no job of its service principal was running.
INSTALL PASS probe run 822801305099705: /api/defaults 200, agentVersion v1.6.2, envSkipsSetupWizard true (autoSetup true); served assets index-D7awpZvy.js + index-BHxzpTyg.css equal the built frontend/dist/index.html; deployed server.js equals the built server.js.
Installer warnings (my own grant attempts refused, quoted): "system.ai.claude-haiku-5-5: EXECUTE not granted (403: the signed-in principal does not have MANAGE on the Model Service)" (same for 42 more system.ai models); "refused to create the catalog inspire_lakebase: 403 PERMISSION_DENIED, no CREATE CATALOG on the metastore".
Fixtures: two neutral tables (orders 5000 rows, support_cases 4000 rows) in a scratch schema, USE SCHEMA + SELECT granted.
Journey start run 976395847257781 submitted on my-aws; rows follow when it ends.
WAITING 976395847257781 read its results.json, then walk REQ-346/418/484 on the session it launches
