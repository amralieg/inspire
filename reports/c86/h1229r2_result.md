# h1229r2 result (REQ-1229)

Step 1: origin/dev already satisfies the row. Fix b4552de1f (viewer_gate probes the listed sources of an MVP App whose pages read only the result table), merged to dev as a282031b5 (ancestor of origin/dev 32288d39c). Later dev commits 84967f117 and a35464e58 add the person-scope matrix and App shell 500 tests.
Closing grep: the only site is shell_core.py viewer source list (listed -> app_uses filter, fallback to listed when app_reads_sql()); no other caller of the filtered list.
Fail-first, run locally on this branch (pytest, app/agent/tests/test_sec02_at1_inside_gate.py): fix reverted -> 2 failed, 8 passed; with fix (dev) -> 10 passed.
Step 3: the row needs a generated MVP App from a full Build MVP run; earlier briefs wb11r2/r3/r4 recorded it NOT-WALKABLE for the same reason and nothing changed. The passing test on dev is the proof. No App, job or schema was created, so D-33 has nothing to delete.
The ledger row in app/docs/requirements/ledger.md is still OPEN; closing it is a coordinator ledger edit, not done here. Not worked on: a live MVP build walk.

REQ-1229 NOT-WALKABLE a282031b5 an MVP App needs a full Build MVP run; fix is on dev (a282031b5) and tests/test_sec02_at1_inside_gate.py fails without it (2 failed) and passes with it (10 passed)
DONE a282031b5
