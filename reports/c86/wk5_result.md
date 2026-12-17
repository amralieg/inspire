# wk5 result (origin/dev e098fb28f, branch scratch/c98_wk5)
Setup: dev built (frontend, backend bundle, notebook bundle: no diff), release v1.6.2 built locally (assets reused from an earlier scratch release of the same agent version, manifest inspire_version v1.6.2 matches), files imported to a workspace folder (assets tar staged through a scratch volume because the workspace import caps at 50 MB), installer run on my-gcp as serverless run 107724840837148 (scratch App inspire-c98-wk5, install schema in an existing catalog). The App did not exist before the install, so no job of its service principal was running.
REQ-810 BLOCKED not walked yet: waiting for the install run
REQ-811 BLOCKED not walked yet: waiting for the install run
REQ-812 BLOCKED not walked yet: waiting for the install run
REQ-813 BLOCKED not walked yet: waiting for the install run
REQ-813a BLOCKED not walked yet: waiting for the install run
REQ-814 BLOCKED not walked yet: waiting for the install run
Created (D-33, to delete before DONE): App inspire-c98-wk5; schema c98_wk5_inst in an existing catalog; schema c98_wk5_stage (volume stage, holds the assets tar) in the same catalog; workspace folders inspire-install-c98-wk5 and c98-wk5-walks; any dbx_inspire_ai_* job the walk creates.
WAITING 107724840837148 when TERMINATED SUCCESS: read the run output, prove the defaults endpoint skips the wizard, walk the six rows (journey.mjs via submit_walk.py, base /Workspace/..., viewports 1440x900 and 1280x800), then clean up
