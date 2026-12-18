# c104w18 result (REQ-1142, REQ-1146, REQ-1147, REQ-1149, REQ-1156)
Build: dry-run v1.6.2-rc.9 of origin/dev 17301a1fa (leak scan 0 hits, nothing published). Profile my-aws, catalog amr_ali_cat_02, warehouse 7c313dcbcd3119c1, scratch App inspire-c98-c104w18, installer folder c98c104w18. Local files: ~/c98w/c104w18/it (rcset ~/rcset_c104w18.json, INSPIRE_RC_SETTINGS).
Install: installer run 383239816949360 submitted 19:46:49Z, still RUNNING at 19:57Z.
Created so far (D-33 cleanup owed): App inspire-c98-c104w18, installer job/run above, workspace folder /Users/<me>/c98c104w18.
Rows not yet walked: REQ-1142 REQ-1146 REQ-1147 REQ-1149 REQ-1156.
Next: when run ends SUCCESS, drive walkSetupSkipped.mjs then per-row walks via submit_walk.py (--base /Workspace/..., '--' before walk args) at desktop and laptop; then D-33 cleanup.
WAITING 383239816949360 my-aws when it ends: confirm App URL via databricks apps get inspire-c98-c104w18, run walkSetupSkipped.mjs, then walk the five rows
