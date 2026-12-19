# hz15 result (REQ-076 REQ-079 REQ-091 REQ-099 REQ-104 REQ-603 REQ-605 REQ-607 REQ-609 REQ-610)

Build: dry-run release v1.6.2-rc.9 from origin/dev 77dfb9587 (leak scan 0 hits, nothing published), staged in the builder's work folder. Rows not yet walked: the install is not done, so no row has a verdict.
Install guard on my-aws refused the install onto inspire-c98-q456status three times (18:32Z, 18:39Z): the App's own service principal had 3 jobs running each time, with new run ids appearing as old ones ended (preview validation, lifecycle check, anomaly detection, started by another session). An install restarts the App and would kill them; guard not narrowed.
Existing walk scripts: REQ-091 walk091, REQ-099 walk099 (needs a built MVP App), REQ-104 walk104, REQ-605 walk605, REQ-609 walk609/walkreq609, REQ-610 walk610 (app/scripts/live_walk). REQ-076, 079, 603, 607 have no walk script yet.
WAITING 916177088680205,839195042638374,192086926305293 my-aws install v1.6.2-rc.9 onto inspire-c98-q456status (python venv with databricks-sdk, INSPIRE_RC_SETTINGS=rcset_hz15.json, release already staged) once the App SP has no active run, then submit the row walks
