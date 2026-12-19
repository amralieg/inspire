# v432 result (REQ-432)

Build: dry-run release v1.6.2-rc.9 of origin/dev 56d14ea0e (nothing published). Profile my-gcp, scratch App inspire-c98-v432, catalog c98_wk8_inst, workspace folder c98v432.
Created (D-33, delete before DONE): App inspire-c98-v432, installer schema/job, workspace folders c98v432, /Workspace/Shared/inspire-ai/apps/inspire-c98-v432.
Gap to walk: Copy button clipboard text and the scrollable statement box of the Permission Required dialog (walker walk300_408.mjs from origin/scratch/c98_wkp1).
Not worked on: walk (waits on the install).

v432r1 note: v432 install run 1018844851204469 (my-gcp, v1.6.2-rc.9) was RUNNING at 14:14Z; drive_install still polling on inspire-w6 (log ~/c98w/v432/it/install.log). Not worked on yet: walk, shots, D-33 cleanup.


v432r2: run 1018844851204469 (my-gcp, installer task 551261577019651) FAILED at step_create_app_and_find_sp: "RuntimeError: Create failed: Failed to create app inspire-c98-v432. Workspace 8259555029405006 has reached the maximum limit of 100 apps." Infrastructure limit, not a product bug; no product code changed.
Resubmit on another profile: my-aws also lists exactly 100 apps (49 inspire-c98-*); direct probe `databricks apps create inspire-c98-v432-probe --profile my-aws` -> "Error: Failed to create app inspire-c98-v432-probe. Workspace 7474654331476930 has reached the maximum limit of 100 apps." my-uae (100 apps) is excluded by the brief, my-adp by the profile rule. The release itself built fine on my-aws (wheels + assets via build_via_proxy.py, settings ~/rcset_v432r2.json); only the App create is refused.
Skipped (destructive, not mine): deleting other builders' scratch inspire-c98-* Apps (my-gcp 58, my-aws 49) to free slots. Needs Amr's go-ahead for deleting finished scratch Apps of closed builders on my-aws.
D-33 cleanup done on my-gcp: deleted workspace folders /Workspace/Shared/inspire-ai/apps/inspire-c98-v432 and /Workspace/Users/<me>/c98v432 (both created by the failed install). App inspire-c98-v432 never existed. Left: no installer schema/job from this run found (schemas in the shared catalog are other builders').
REQ-432 BLOCKED not walked: no scratch App could be created on any allowed profile (Apps cap 100 reached on my-gcp and my-aws).

BLOCKED Apps limit of 100 reached on my-gcp and my-aws: "Failed to create app inspire-c98-v432-probe. Workspace 7474654331476930 has reached the maximum limit of 100 apps."
