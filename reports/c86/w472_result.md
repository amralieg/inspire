REQ-472a BLOCKED not walked: no install (clone rate-limited ~35 min of the 3600s budget); dev feb9e7a59
REQ-472b BLOCKED not walked: same
REQ-472d BLOCKED not walked: same
REQ-472e BLOCKED not walked: same
REQ-472f BLOCKED not walked: same
Created on my-aws: nothing (no App, job, alert, dashboard or Genie space), so D-33 has nothing to delete. my-aws auth OK.
Findings so far: inspire_installer.py runs only as a workspace notebook (needs dbutils). Installing origin/dev needs the four release files (installer, App zip, assets tar, manifest.json) built from dev, uploaded next to the installer, and setting local_files=1. Then: no running job of the App SP, run discovery, then walkfix472.mjs via submit_walk.py --base /Workspace/... -- ... (parts a, b, d, e, f).
BLOCKED clone rate limit (github.com/amralieg/inspire) used the time budget; install plus discovery do not fit in the remaining time. Respawn with a fresh budget; branch scratch/c98_w472 is at dev feb9e7a59.
