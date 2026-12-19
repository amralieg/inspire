# mdscope2r3 (D-SCOPE2), continued from mdscope2r2

Step 1: origin/dev 85941850f already satisfies D-SCOPE2 (landed in squash e80ada8d6 and later):
- open scope = current, not held back, data_quality_flag 'ok': server/shell_facts.py flagged_ok_sql (used at shell_facts.py:348, :541 for Genie counts) and shell_sql.py:2801, 3832.
- "Could not be checked" filter: shell_sql.py:3935, web test web/test/uncheckedWork.test.mjs.
- "Wake now": web/src/records.js:616 (WAKE_WORD), Records.jsx:521, 999.
No code change needed on this branch. Closing grep: `git grep -n flagged_ok_sql origin/dev -- app/agent/agent/app_shell/server` shows the one definition shared by Work, Genie and trends.

Step 3 live proof: build v1.6.2-rc.9 (dry-run) of 85941850f, installer run 692099684056851 on my-uae, scratch App inspire-c98-mdscope2r2, catalog inspire_01.
Created (D-33, delete before DONE): App inspire-c98-mdscope2r2, workspace folder /Users/<me>/c98mdscope2r2, schema(s) the installer makes in inspire_01.

D-SCOPE2 FIXED-ON-DEV 85941850f (live walk pending)
Run 692099684056851 (installer, my-uae): TERMINATED SUCCESS; App inspire-c98-mdscope2r2 RUNNING on my-uae (checked with databricks apps get).
Smoke walk run 984238612433057 (my-uae) submitted against the App; results folder /Workspace/Users/<me>/walks_mdscope2r3/smoke_20261219T110304Z. Purpose: confirm whether the installed App exposes the Work / Could-not-be-checked / Wake-now screens (they live in the generated MVP app shell, which needs a built MVP); if not, D-SCOPE2 is NOT-WALKABLE and the dev tests (web/test/uncheckedWork.test.mjs, p50_unchecked_tab_test.py) are the proof.
Created (D-33, delete before DONE): App inspire-c98-mdscope2r2, workspace folder c98mdscope2r2, walk folder walks_mdscope2r3, the installer schema in inspire_01.
WAITING 984238612433057 my-uae read the smoke results (databricks workspace export-dir), decide walkable vs NOT-WALKABLE, walk or record, then delete the App and folders
