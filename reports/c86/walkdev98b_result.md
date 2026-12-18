# walkdev98b result (base scratch/c98_walkdev98, branch scratch/c98_walkdev98b)
Run 134895836664668 (walkdev98 install, serverless, my-gcp): TERMINATED FAILED, task installer. Error verbatim: "RuntimeError: App compute did not reach ACTIVE after 5 minutes (still STARTING). Start it manually: Compute -> Apps -> inspire-c98-walkdev98 -> Start, then re-run."
Afterwards the App compute was ACTIVE (app_status UNAVAILABLE, nothing deployed, service principal id 214120002969902, no job of it running). This failure is compute start latency, not the delegate-principal step: that step was not reached.
Relaunched once: same installer notebook, serverless run 2114183224896 (my-gcp).
REQ-1404 BLOCKED not walked: install run 2114183224896 pending
REQ-1413 BLOCKED not walked: install run 2114183224896 pending
REQ-1422 BLOCKED not walked: install run 2114183224896 pending
C98-DELEGATE-PRINCIPAL BLOCKED not proven or disproven: first run failed before it, relaunch 2114183224896 pending
Created (D-33, delete before DONE): App inspire-c98-walkdev98; schema c98_walkdev98_inst in an existing catalog; workspace folders inspire-install-c98-walkdev98 and c98-walkdev98-walks; any dbx_inspire_ai_* job the walk creates for the App's service principal.
WAITING 2114183224896 when TERMINATED SUCCESS: read the output, open the App, walk the four rows (journey.mjs via submit_walk.py, --base /Workspace/..., 1440x900 and 1280x800), then D-33 cleanup; if it failed, quote the failing task and error here
Install run 2114183224896 TERMINATED SUCCESS (my-gcp); App inspire-c98-walkdev98 RUNNING, compute ACTIVE. Fixture: existing scratch data schema, read grants to walk SP and App SP. Journey start walk submitted: run 1067165398473326 (my-gcp), results folder walkdev98b_20261218T015334Z under the walks base.
WAITING 1067165398473326 read results.json, record one PASS/FAIL per row at 1440x900 and 1280x800, then D-33 cleanup
