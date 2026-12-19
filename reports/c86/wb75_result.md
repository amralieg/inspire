# wb75: live-walk proof for REQ-346 REQ-348 REQ-374 REQ-421 REQ-426
Build under test: origin/dev 484920d7af817003c4664b3a83148d70136c3418, dry-run release v1.6.2-rc.9 (leak scan 0 hits), scratch App inspire-c98-wb75 on my-gcp, catalog c98_wk8_inst (pre-existing).
Installer run 766791532775467 (my-gcp). Python suite run 817756739709064 (my-aws, py suite, files for REQ-346/348/374/421). Node suite for REQ-426: GitHub CI run 50483148894 on 484920d7a (serverless node suites are on hold).
Next: when the installer ends SUCCESS, check /api/health, served asset hash, walk smoke.mjs at 1440x900 and 1280x800 via submit_walk.py; read the py run; read the CI run; then D-33 cleanup (delete App inspire-c98-wb75).
WAITING 766791532775467 my-gcp when installer run SUCCEEDS: health + asset hash + smoke walk both viewports; then read py run 817756739709064 (my-aws) and GitHub CI 50483148894, write row lines, delete App inspire-c98-wb75
