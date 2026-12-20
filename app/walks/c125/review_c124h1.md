# Review c124h1 (REQ-149, REQ-478) head a1f3793f3, vs origin/dev

Verdict: CHANGES (1 High, 1 Medium)

## What changed
- inspire_setup.py:1940-1982: _lakebase_psycopg() and _lakebase_database_create(). The installer makes the Lakebase role of the App identity, gets a credential and runs exactly `GRANT CREATE ON DATABASE "<db>" TO "<sp>"`. Without psycopg, or when a step is refused, it returns one plain fallback line. Nothing is pip-installed at run time.
- step_grant_permissions:2659-2663 calls it when lakebase_ready and granted.
- test_setup.py:814: GrantPlanTest patches _lakebase_database_create with return_value=(True, ...).
- REQ-478: an UpFrontGrantsTest plan check only (the behaviour is already on dev).

## Tests (run here, unittest)
- test_req149_database_create: dev 6 ERROR of 7 (the REQ-478 plan check passes on dev, as declared); branch 7/7 OK. Fail-first confirmed for the 6 REQ-149 tests.
- test_setup: branch OK.
- Mutation: with the call site at inspire_setup.py:2659 changed to `if False:`, test_setup and test_req149_database_create still pass. See finding 2.

## Findings
1. High, data-correctness / evidence, inspire_setup.py:1940-1958. REQ-149 works only when the installer notebook can import psycopg, and nothing gives it psycopg. psycopg is declared only in app/agent/requirements.txt; app/installer has no dependency or environment spec for it, and the branch removed the run-time pip install. Failing scenario: a serverless installer run without psycopg prints the fallback line every time. No CREATE is ever granted, and Builds still stop on "permission denied for database", which REQ-149 is meant to remove. The PASS claim rests on unit tests with an injected connect. No serverless installer run shows the ✅ line ("not live-walked", c124h1.md). Fix: declare psycopg[binary] in the installer notebook's environment (an install-time dependency, not a run-time pip), or run the GRANT through an API the installer already reaches. Prove it with one serverless installer run whose output shows "CREATE on the Lakebase database ... ✅". Until then REQ-149 is not DONE (LEDGER FREEZE).
2. Medium, test-coverage, test_setup.py:814 + test_req149_database_create.py:100. Yes: the harness stubs out the behaviour under test at its call site. GrantPlanTest replaces _lakebase_database_create with a return_value and never asserts it was called. The only call-site test is a source-order grep (src.index), which passes even when the call is dead code (mutation above). Failing scenario: the `if lakebase_ready and granted:` guard is changed or removed and the install silently stops granting CREATE, with every test green. Fix: in GrantPlanTest use a MagicMock and assert it was called once with (ctx, sp, lakebase) when Lakebase is ready. Assert it is not called when it is not ready. Assert that (False, line) puts the line in LAKEBASE_SUMMARY. Then drop the source grep.

## Hygiene
No customer names (pg.example, example.com). No local paths. No App deletes. The GRANT is exact (one database, one principal). A raw Postgres error is cut to 200 characters on one line.
