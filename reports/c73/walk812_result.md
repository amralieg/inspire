# walk812 result (REQ-812 value map, REQ-UPG-01 provisional value Edit)
Branch scratch/c73_walk812 from origin/dev 5583fc409 (contains 4e7b891d8 and 7270d20d4).
R01 PASS install: release v1.6.2 built from dev 5583fc409 (assets via build_assets.py, release.py build); installed through the workspace installer (local release files, serverless run 300163985365327 on my-adp) as App inspire-w812-c73, schema vibe_dryrun_smoke_v2.inspire_w812_c73 created by the installer (no SP grant needed, so C73-INSTALL-SPGRANT not hit).
R02 PASS setup wizard skipped: /api/defaults answered 200 with inspireDatabase set, sessions endpoint 200 first_run true (walk run 520296883576482). Served assets index-DDyMVSaF.js and index-Bfb111OH.css equal frontend/dist of the build.
Harness fix: app/scripts/live_walk/submit_walk.py passes the /Workspace path to the job (out folder was unwritable); the live_walk harness is added from the coordinator's probe folder.
R03 PASS Discover launched as non-admin walk user (inspire_test_nonadmin) on App inspire-w812-c73: wizard rows J01..W09 and M01 all PASS at 1440x900 (walk run 528216575728156, session 179726160558289834, Discover job run 1029001000812911 on my-adp) over 4 tables x 500 rows in scratch schema vibe_dryrun_smoke_v2.w812_src (not my-uae).
Hand grants (scratch only): CREATE SCHEMA was not needed. GRANT USE SCHEMA, SELECT ON SCHEMA vibe_dryrun_smoke_v2.w812_src TO the walk SP (0d4c78d5-d396-495b-ba46-10076e4dfad9); the first walk (run 778110325501322) failed at the Data step because the walk SP could not see the source tables, so it was cancelled and rerun after the grant.
R04 BLOCKED REQ-812 value map walk (Review and Overview, 1440x900 and 1280x800): needs the finished Discover run, which was still running at the 3600 s budget. Not walked.
R05 BLOCKED REQ-UPG-01 provisional value Edit dialog: same dependency. Not walked.
Not worked on: R04 and R05 until Discover ends; command to continue: journey.mjs --phase review --session 179726160558289834 --wait, then a value map walk for REQ-812 and REQ-UPG-01 (no walk script exists yet in live_walk).
WAITING 1029001000812911
