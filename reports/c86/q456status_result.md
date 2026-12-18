# q456status result

REQ-456-status: ledger row asks that account users hold USE CATALOG + USE SCHEMA on the Inspire and data catalogs and that a refused GRANT stops the install with the exact GRANT.
Step 1: origin/dev already satisfies it. Fix 9b350764d (ancestor of origin/dev 92c9a45ed) grants USE CATALOG and USE SCHEMA on every data catalog to `account users`; later commits 5da955468, 1d875e1d8, 68ccfffbd, b93a05eed extend it. Fail-first test on dev: app/installer/test/test_setup.py test_account_users_also_get_use_schema_on_every_data_catalog_and_a_refusal_names_it and test_a_refused_account_users_grant_on_a_data_catalog_stops_the_install_with_the_exact_grant. Run from app/installer/test on this branch: `python3 -m unittest test_setup -k account_users` = 7 tests OK. No code change needed on this branch.
Step 3: live install of origin/dev 92c9a45ed on my-aws as scratch App inspire-c98-q456status in progress (wheels built via pypi-proxy, dry-run release assembling).

REQ-456-status PASS-pending-live origin/dev@92c9a45ed unit evidence above; live walk pending
