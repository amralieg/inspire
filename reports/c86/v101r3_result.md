# v101r3 result (continues v101r2)
Build: dry-run v1.6.2-rc.9 from origin/dev cbd61fded, installer run 474902739824910 on my-gcp (catalog c98_wk8_inst, App inspire-c98-v101).
Inherited from v101 (above). Run 474902739824910 on my-gcp FAILED: infrastructure, 'Workspace has reached the maximum limit of 100 apps' (inspire_setup.py:1473, create app). Resubmitted once on my-aws (catalog amr_ali_cat_02, same dev cbd61fded release).

# v101r2 (continues v101r1)
Run 525363299947578 on my-aws FAILED: infrastructure, 'Workspace 7474654331476930 has reached the maximum limit of 100 apps' (inspire_setup.py:1473, create app). Third attempt on my-gcp (97 to 99 of 100 apps at the time) with a fresh dry-run build v1.6.2-rc.9 from the same dev cbd61fded, installer run 793478410608163 (catalog c98_wk8_inst, App inspire-c98-v101).

# v101r3 (continues v101r2)
Run 793478410608163 on my-gcp FAILED (INTERNAL_ERROR/FAILED, task installer): infrastructure, not a product bug. Error: "RuntimeError: Create failed: Failed to create app inspire-c98-v101. Workspace 8259555029405006 has reached the maximum limit of 100 apps." (inspire_setup.py:1473 step_create_app_and_find_sp, called from inspire_setup.py:3064). The workspace holds 100 apps; inspire-c98-v101 was not created. Third occurrence (my-gcp, my-aws, my-gcp); per the v101r2 instruction no further resubmit. No app, job or schema of this task exists, so nothing to delete (D-33). Deleting other apps to free a slot was not attempted: they are not owned by this task (destructive step, skipped).
REQ-101 BLOCKED Workspace 8259555029405006 has reached the maximum limit of 100 apps (run 793478410608163, my-gcp; earlier 474902739824910 my-gcp and 525363299947578 my-aws same error); no walk, no screenshots.
BLOCKED REQ-101 install needs a free app slot: "Failed to create app inspire-c98-v101. Workspace 8259555029405006 has reached the maximum limit of 100 apps."
