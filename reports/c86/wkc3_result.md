# wkc3 result (REQ-1454, REQ-1458), my-gcp, origin/dev ac83b936b (agent v1.6.2)
Setup: app zip built from dev (package-for-workspace.sh), release folder from the cached v1.6.2 assets (release.py build + verify: 0 failures), staged through a scratch volume (run 446404653329921 SUCCESS), installed by the workspace installer notebook with local files as run 513303883390123. The App did not exist before the install, so no job of its service principal was running.
Created (D-33, to delete before DONE): App inspire-c98-wkc3; catalogs c98_wkc3_inst and c98_wkc3_data; workspace folder c98wkc3 (and c98wkc3-walks); any dbx_inspire_ai_* job the walk creates.
REQ-199 BLOCKED not walked yet: waiting for the install run
REQ-200 BLOCKED not walked yet: waiting for the install run
REQ-214 BLOCKED not walked yet: waiting for the install run
REQ-269 BLOCKED not walked yet: waiting for the install run
REQ-285 BLOCKED not walked yet: waiting for the install run
REQ-288 BLOCKED not walked yet: waiting for the install run
REQ-319 BLOCKED not walked yet: waiting for the install run
REQ-329 BLOCKED not walked yet: waiting for the install run
REQ-330 BLOCKED not walked yet: waiting for the install run
REQ-331 BLOCKED not walked yet: waiting for the install run
WAITING 513303883390123 when TERMINATED SUCCESS: confirm the defaults endpoint skips the wizard, build one MVP with Grouping, walk the rows
