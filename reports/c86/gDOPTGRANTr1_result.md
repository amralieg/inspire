# gDOPTGRANTr1 result (continues gDOPTGRANT, D-OPTGRANT, Medium)

D-OPTGRANT PASS scratch/c98_gDOPTGRANTr1 cbd61fded already satisfied on origin/dev (REQ-131, REQ-216, REQ-239, REQ-313); no new code. Evidence by clause:
- Optional grant in Permission Required with Copy, never blocks a rebuild: frontend/test/ui/optionalGrantDialog.ui.test.mjs PASSED in GitHub CI run 50490503240 (head cbd61fded), job "frontend browser suite 3/4": "an optional Lakebase grant opens Permission Required labelled optional, with Copy, and a rebuild still submits after it is closed (5823ms)".
- Marked optional in plain words: agent/tests/unit/rc2_lakebase_optional_test.py is in the python unit shards of the same run; across all 10 shards the only failing python test is tests/test_serverless_ci.py:330 (shard 7/10: 1 failed, 1907 passed), not this file.
- The same run's other failures are unrelated to this row and not caused by this docs-only branch: frontend unit "every SaveButton with a disabled rule names the reason" (2/6), "L6c: no small-text in the shared files" (6/6), app_shell web 4/4 "a line the App fixed shows once at the top...", backend node suite, frontend browser 2/4 and 4/4, notebook/size/embed/leak checks. These are on origin/dev and belong to other rows.
- Not run by me: no local pytest/node_modules; no live walk (needs a Lakebase-refused person; row is covered by the passing browser UI test). NOT-WALKABLE in a scratch App without a refused grant.
- D-33: nothing created (no App, job, alert, dashboard, Genie space), nothing to delete.

DONE cbd61fded
