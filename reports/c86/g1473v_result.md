# g1473v (REQ-1473): use-case runs stopped without writing their outcome

D-1 (recorded): origin/dev already carries the REQ-1470 value-formula gate; the a1473ucr1 fix was reverted on dev (its class-2 tests clash with it). I did not redo class 2. Classes 1 and 3 of a1473ucr1 are not re-applied here: the two new validate runs show two other classes, fixed below.

Evidence read (my-gcp, read-only): job runs 1101037777283142 and 406410609812667, both InspireOutcomeMissing from an exception inside run_use_case().

| Class | Root cause | Fix |
|---|---|---|
| (a) ValueError "Invalid top reason for entity <id>" | the number rule makes generated code stop the run on a top reason that packs a second number; the reason text was built by generated code and reached that check | `keep_reasons` (the one tested helper every row's top_reasons goes through) leaves such a fact out, like a missing number: app/agent/agent/inspire_lib.py GENIE_NUMBER_TEXT_SOURCE; rule text unchanged (decided tests pin it) |
| (b) TypeError "unsupported operand type(s) for *" (float * decimal.Decimal) | Spark Connect `toPandas()` returns DECIMAL columns as Decimal objects, so pandas arithmetic with a float column fails; the existing guard only covered createDataFrame (write side) | `inspire_guard_to_pandas` / `inspire_decimals_read` in app_shell/result_history.txt, installed by `inspire_guard_decimals` before run_use_case: DECIMAL with scale becomes float64, scale 0 becomes Int64 |

Fail-first: on origin/dev code the 3 new tests fail (KeyError inspire_guard_to_pandas x2; keep_reasons keeps the packed reasons); after the fix: fixready6_formula_columns_decimal_test.py + v130_genie_value_test.py 147 passed (python3 venv, pytest), backend/test/noCompanyNames.test.js 11 passed. Tests added to the existing files (no assertion edited): fixready6_formula_columns_decimal_test.py (2), v130_genie_value_test.py (1).
Closing grep: the only reason builder is keep_reasons (GENIE_NUMBER_HELPERS); the only toPandas read path for generated notebooks is the DataFrame class patched by inspire_guard_to_pandas (connect, classic, base).
Checks: cmp of both agent notebook copies identical; gen_notebooks current; bundle-agent-notebook leaves no further diff; result_history pin refreshed via embed.write_pins (embed.py `write` itself needs `npm run build`/vite, absent here, and the web source is unchanged; coordinator CI runs `embed.py check --build`). Node suites not submitted on serverless (CI hold); frontend untouched.
Lines: src +50 -1 (inspire_lib.py, result_history.txt; regenerated copies not counted), tests +45 -0.
Created no App, job, alert, dashboard or Genie space (D-33).

REQ-1473 FIXED scratch/c98_g1473v 597075d39831a65d0d54bdd16835b1e906fe2f1c classes (a) and (b) fixed at the shared helpers; proof is the fail-first tests above, no serverless run submitted (the path is pure python, covered by the unit files).
WALK: at 1440x900 and 1280x800, on an installed build with this branch: regenerate and run one use case whose rows carry a DECIMAL measure multiplied by a float column and whose reasons carry two numbers; the validate run must end with an outcome (written or stopped with a reason), never InspireOutcomeMissing, and no top reason holds a second number.
DONE 597075d39831a65d0d54bdd16835b1e906fe2f1c
