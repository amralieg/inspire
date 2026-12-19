# mdscope2r4 (D-SCOPE2), continued from mdscope2r3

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

mdscope2r4 step: read smoke run 984238612433057 (my-uae, TERMINATED SUCCESS). All 8 HOME rows (desktop, laptop, wide, phone x light, dark) PASS: status 200, 0 console errors, 0 page errors, 0 bad responses. The installed App serves only the landing page (Discover, Analyze, How it works, Agent, What you get, Try it, Get Started); the Work, Could-not-be-checked and Wake-now screens live in the generated MVP app shell, which needs a built MVP and is not part of the installer App. No such controls exist to click.
D-SCOPE2 NOT-WALKABLE 85941850f (screens exist only in a built MVP shell; installed App is the landing page; proof is the passing dev tests web/test/uncheckedWork.test.mjs and p50_unchecked_tab_test.py plus the closing grep of flagged_ok_sql above). No code change on this branch.
Cleanup (D-33): App inspire-c98-mdscope2r2 deleted (state DELETING, compute releasing); workspace folders walks_mdscope2r3 and c98mdscope2r2 deleted (get-status: does not exist). Not deleted (destructive, listed for Amr): the schema(s) the installer created in catalog inspire_01 on my-uae, and the App source folder under /Workspace/Shared/inspire-ai/apps/ if it remains after the App delete.
DONE cdd6a3603
