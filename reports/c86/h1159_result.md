# h1159 result (REQ-1159)

Row: walk445j report "R03 FAIL (C80-MVPAPP-500), R04 BLOCKED (needs --value-sql)". It is a walk status line of REQ-634, not a separate product defect.

- R03 (C80-MVPAPP-500, generated App 500 on GET /api/app, `No module named requests`): already on origin/dev. Guard test 78a717e21 (v141_app_shell_test.py, test_every_module_of_the_generated_app_imports_only_what_the_app_runtime_or_the_app_itself_provides) checks every shell module's imports; follow-ups a35464e58 and a282031b5 (REQ-1229). I did not run that test here (no pytest on this Arclet); the coordinator's CI run is the proof.
- R04 (needs --value-sql): `--value-sql` is an argument of the walk driver, not a flag in the repo (grep finds only the money_value_sql helper in shell_facts.py and shell_sql.py). It is a walk-input gap and belongs to REQ-634's next walk.
- No code change. No live walk, App, job or dashboard created, so D-33 has nothing to delete.

REQ-1159 DUPLICATE scratch/c98_h1159 of REQ-634 (R03 fixed on dev by 78a717e21 / a282031b5, untested by me; R04 is a walk-driver argument)
DONE 4f188d30e
