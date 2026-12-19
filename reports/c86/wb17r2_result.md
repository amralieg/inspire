# wb17r2 (continues wb17r1) live-walk proof (REQ-225 REQ-229 REQ-230 REQ-232 REQ-238 REQ-241)
Dev sha d3e8b1a94487a7c084ab7a1d4124d9da25f9fdbc. Dry-run build v1.6.2-rc.9-dry (assets sha256 1165374c84c0), scratch App inspire-c98-wb17 on my-aws, catalog schema of my own.
Installer run 938058741526017 submitted 08:27Z on my-aws; install not yet confirmed.
REQ-225 PENDING d3e8b1a94 no walk yet; builder says NOT-WALKABLE (Python-suite failure list), proof is a serverless Python suite run
REQ-229 PENDING d3e8b1a94 no walk yet; builder says NOT-WALKABLE (shell list-query contract tests)
REQ-230 PENDING d3e8b1a94 no walk yet; builder says NOT-WALKABLE (Genie-facing vs person-facing text tests)
REQ-232 PENDING d3e8b1a94 no walk yet; needs a built per-user MVP App, Save busy state and no 403
REQ-238 PENDING d3e8b1a94 no walk yet; needs a vibe-keep side output and the Genie Agent check
REQ-241 PENDING d3e8b1a94 no walk yet; needs v6 live plus v7 side App, Build page live version
Created so far (D-33 cleanup at the end): App inspire-c98-wb17, installer job runs, workspace folder c98wb17, install schema in amr_ali_cat.
Install confirmed: run 938058741526017 TERMINATED SUCCESS on my-aws; App https://inspire-c98-wb17-7474654331476930.aws.databricksapps.com RUNNING, build v1.6.2-rc.9-dry from d3e8b1a94.
Serverless py suite run 406892313244439 on my-aws (sha d3e8b1a94, files for REQ-225/229/230/232/238 gates) submitted; smoke walk (hash, console, 4xx/5xx at both viewports) submitted from the installed App.
REQ-232, REQ-238, REQ-241 need a published per-user MVP App and a keep-previous v6+v7 pair (two full builds, hours); none exists on this fresh install, so no UI proof is possible in this session.
wb17r2 finding: run 406892313244439 (py, my-aws, d3e8b1a94, 2 attempts, 1467s) FAILED 18 of 4454 tests: 1 v166_names_bound_once (_implement_widget_read defined twice in the agent notebook, lines 27392/27422), 1 v230_app_publish_honesty (range "0 to 1, or empty" read as "0 to 1" by the REQ-251 alt-range branch instead of refused), 16 v230_genie_output_cap / v230_genie_relay_live_log (urllib URLError to the local relay on serverless; the same tests PASS locally at d3e8b1a94).
wb17r2 finding: the first two are product failures at d3e8b1a94; at current dev 80ffe7d91 the 3 files (v166, v230_app_publish_honesty, v230_genie_output_cap) pass locally, 25 passed, so dev already carries the fix. No product change made in this task. First place to look if they recur: app/agent/agent/dbx_inspire_ai_agent.ipynb normalize_genie_fill_widgets (RANGE-ALT branch).
REQ-225 PENDING d3e8b1a94 py gate run failed on unrelated v166/v230 files; re-run at dev 80ffe7d91 submitted (run 582127676272135, my-aws, v166*+v230*)
REQ-229 PENDING d3e8b1a94 no failure in its files in run 406892313244439; no row-specific re-run yet
REQ-230 PENDING d3e8b1a94 v230 relay tests fail on serverless with URLError (pass locally); re-run at dev 80ffe7d91 is run 582127676272135
REQ-232 BLOCKED UI proof needs a published per-user MVP App (a build of hours); none exists on this install; backend gate not separately proven
REQ-238 BLOCKED UI proof needs a vibe-keep side output; no such build exists; backend gate not separately proven
REQ-241 BLOCKED UI proof needs a v6 + v7 keep-previous App pair; no such build exists
D-33 pending: App inspire-c98-wb17, installer job runs, workspace folder c98wb17, install schema in my own catalog; deleted after run 582127676272135 is read (smoke walk of the installed App was submitted by wb17r1, its result was not read).
WAITING 582127676272135 my-aws read the run result (v230 relay tests on serverless at dev 80ffe7d91), set rows 225/229/230, then D-33 cleanup of App inspire-c98-wb17 and the install schema
