REQ-472a BLOCKED not walked: no install (clone rate-limited ~35 min of the 3600s budget); dev feb9e7a59
REQ-472b BLOCKED not walked: same
REQ-472d BLOCKED not walked: same
REQ-472e BLOCKED not walked: same
REQ-472f BLOCKED not walked: same
Created on my-aws: nothing (no App, job, alert, dashboard or Genie space), so D-33 has nothing to delete. my-aws auth OK.
Findings so far: inspire_installer.py runs only as a workspace notebook (needs dbutils). Installing origin/dev needs the four release files (installer, App zip, assets tar, manifest.json) built from dev, uploaded next to the installer, and setting local_files=1. Then: no running job of the App SP, run discovery, then walkfix472.mjs via submit_walk.py --base /Workspace/... -- ... (parts a, b, d, e, f).
(carried from w472; no walk done yet)
w472r2 notes: built v1.6.2-rc.9 from branch base dev feb9e7a59 (wheels via pypi-proxy, release.py build); first installer run 99149627791888 FAILED (my setup: scratch catalog c98_w472_inst cannot be created, Default Storage needs the UI, so catalog amr_ali_cat_02 is used). Second installer run 93199780544249 on my-aws for scratch App inspire-c98-w472, release files in workspace folder /Users/<me>/c98w472/v1.6.2-rc.9.
Created (D-33, delete before DONE): App inspire-c98-w472, schemas the installer makes in amr_ali_cat_02, workspace folder c98w472.
WAITING 93199780544249 my-aws when run is TERMINATED SUCCESS: confirm App inspire-c98-w472 is RUNNING and its SP has no other job, run discovery, then walkfix472.mjs via submit_walk.py --base /Workspace/... -- (parts a,b,d,e,f)
