# wb17 live-walk proof (REQ-225 REQ-229 REQ-230 REQ-232 REQ-238 REQ-241)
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
WAITING 406892313244439 my-aws read results of py run and smoke walk, set rows 225/229/230 and the 232/238 backend gates, record 232/238/241 UI as BLOCKED with the missing build, then D-33 cleanup of App inspire-c98-wb17
