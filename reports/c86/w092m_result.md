# w092m result (REQ-092, REQ-506): scratch/c98_w092r9 merged onto dev
Before (merged branch, shell web suite): genieFirstLoad "REQ-092: after a build finishes, the Genie panel says how the latest run ended when opened" FAIL (locator [data-build-status] timeout 20000ms); the fixed-line pageFailure test passed when run in isolation (60/61 pass).
Root cause: buildLineOf (freshness.js) only read last_run.result, so a last run in the runs-list shape (status) showed no line; the decided test feeds status. Fix: fall back to status via latestRunText when result is absent.
After: genieFirstLoad + pageFailure + usable (incl. the new buildLineOf test) 39/39 pass.
Embed/notebooks: embed write, gen_notebooks write, bundle-agent-notebook run; embed check clean; both notebook copies identical and valid JSON; noCompanyNames 11/11.
Python: v173 test_the_words_travel_inside_shell_sql_so_the_embed_gate_names_their_drift passes (4 other tests in that file need psycopg/sqlglot, absent in this scratch env, unrelated).
REQ-092 PASS merge fixed on branch scratch/c98_w092m
DONE 7dea12fe8
