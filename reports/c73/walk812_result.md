# walk812 result (REQ-812 value map, REQ-UPG-01 provisional value Edit)
Branch scratch/c73_walk812 from origin/dev 5583fc409 (contains 4e7b891d8 and 7270d20d4).
R01 PASS install: release v1.6.2 built from dev 5583fc409 (assets via build_assets.py, release.py build); installed through the workspace installer (local release files, serverless run 300163985365327 on my-adp) as App inspire-w812-c73, schema vibe_dryrun_smoke_v2.inspire_w812_c73 created by the installer (no SP grant needed, so C73-INSTALL-SPGRANT not hit).
R02 PASS setup wizard skipped: /api/defaults answered 200 with inspireDatabase set, sessions endpoint 200 first_run true (walk run 520296883576482). Served assets index-DDyMVSaF.js and index-Bfb111OH.css equal frontend/dist of the build.
Harness fix: app/scripts/live_walk/submit_walk.py passes the /Workspace path to the job (out folder was unwritable); the live_walk harness is added from the coordinator's probe folder.
