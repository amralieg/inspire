# wk2 result (my-adp; App inspire-c98-wk2; branch scratch/c98_wk2 from origin/dev e098fb28f)
Setup: dev built (frontend, backend bundle, notebook bundle) into the workspace zip, assets reused from an existing scratch release (manifest inspire_version v1.6.2), release files assembled locally as v1.6.2-rc.9 (no GitHub publish), staged to a workspace folder, installer submitted on my-adp as serverless run 272266253563593 (local_files=1, install schema in an existing catalog because catalog creation needs a storage root). No job of the App's service principal existed: the App did not exist before the install.
REQ-628b BLOCKED not walked yet: waiting for the install run
REQ-781 BLOCKED not walked yet: waiting for the install run
REQ-783 BLOCKED not walked yet: waiting for the install run
REQ-787b BLOCKED not walked yet: waiting for the install run
REQ-793 BLOCKED not walked yet: waiting for the install run
REQ-795 BLOCKED not walked yet: waiting for the install run
Created (D-33, to delete before DONE): App inspire-c98-wk2; schema c98_wk2_inst in an existing catalog; workspace folder inspire-install-c98-wk2 (and a walks folder); any dbx_inspire_ai_* job the walk creates.
WAITING 272266253563593 when TERMINATED SUCCESS: read the run output, prove defaults endpoint skips the wizard, walk the six rows (journey.mjs via submit_walk.py, --base /Workspace/..., 1440x900 and 1280x800), then D-33 cleanup
