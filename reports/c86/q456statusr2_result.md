# q456statusr2 result (continues q456statusr1)

REQ-456-status: ledger row asks that account users hold USE CATALOG + USE SCHEMA on the Inspire and data catalogs and that a refused GRANT stops the install with the exact GRANT.
Step 1: origin/dev already satisfies it. Fix 9b350764d (ancestor of origin/dev 92c9a45ed) grants USE CATALOG and USE SCHEMA on every data catalog to `account users`; later commits 5da955468, 1d875e1d8, 68ccfffbd, b93a05eed extend it. Fail-first test on dev: app/installer/test/test_setup.py test_account_users_also_get_use_schema_on_every_data_catalog_and_a_refusal_names_it and test_a_refused_account_users_grant_on_a_data_catalog_stops_the_install_with_the_exact_grant. Run from app/installer/test on this branch: `python3 -m unittest test_setup -k account_users` = 7 tests OK. No code change needed on this branch.
Step 3: live install of origin/dev 92c9a45ed on my-aws as scratch App inspire-c98-q456status in progress (wheels built via pypi-proxy, dry-run release assembling).

Install: build of origin/dev 92c9a45ed (dry-run release v1.6.2-rc.6-dry, leak scan 0 hits) uploaded to the my-aws workspace folder c98q456status; installer job run 379960662169329 submitted for scratch App inspire-c98-q456status (catalog amr_ali_cat).
Next step after SUCCESS: SHOW GRANTS on the Inspire catalog/schema must list `account users` with USE CATALOG and USE SCHEMA; walk the App at 1440x900 and 1280x800 (0 console errors, no 4xx/5xx, screenshots); then delete the scratch App, installer job runs and the workspace folder c98q456status (D-33).
REQ-456-status PASS(unit, dev 9b350764d + later) origin/dev@92c9a45ed: live row pending
Run 379960662169329 (my-aws) FAILED: InspireTrustError, the driver was given tag v1.6.2-rc.6-dry but the installer is baked with v1.6.2-rc.6 (driver misuse, not a product bug, not infrastructure). Fix: staged the same release under the real tag and resubmitted: installer run 601316046936267 on my-aws, same scratch App inspire-c98-q456status.
Cleanup owed (D-33): scratch App inspire-c98-q456status, installer job runs, workspace folder c98q456status (both v1.6.2-rc.6 and stale v1.6.2-rc.6-dry).
Install run 601316046936267 (my-aws) TERMINATED:SUCCESS. App inspire-c98-q456status RUNNING, deployment bundle_20261218_154317 SUCCEEDED.
SHOW GRANTS (my-aws, amr_ali_cat): account users hold USE CATALOG and USE SCHEMA on CATALOG amr_ali_cat, and USE SCHEMA on SCHEMA amr_ali_cat._inspire. Grant half of REQ-456-status PASS live.
Smoke walk (both viewports) submitted: run 155322016622103 my-aws, results folder /Workspace/Users/amr.ali@databricks.com/c98q456statusr2walks/q456statusr2_20261218T155926Z
Walk run 155322016622103 (my-aws, smoke.mjs) TERMINATED:SUCCESS on build origin/dev 92c9a45ed (dry-run v1.6.2-rc.6), App https://inspire-c98-q456status-7474654331476930.aws.databricksapps.com
REQ-456-status PASS live 1440x900 (HOME_desktop light+dark): HTTP 200, 0 console errors, 0 page errors, 0 4xx/5xx, home renders (Discover, Analyze, Try it). Screenshots HOME_desktop_light.png, HOME_desktop_dark.png in results folder q456statusr2_20261218T155926Z/shots.
REQ-456-status PASS live 1280x800 (HOME_laptop light+dark): HTTP 200, 0 console errors, 0 page errors, 0 4xx/5xx. Screenshots HOME_laptop_light.png, HOME_laptop_dark.png.
REQ-456-status PASS grants: SHOW GRANTS shows account users USE CATALOG + USE SCHEMA on catalog, USE SCHEMA on the Inspire schema, after installer run 601316046936267 SUCCESS. Unit proof on dev: test_setup account_users tests (7 OK). No code change on this branch.
Not verified: served asset hash against build hash (the walk only loads the page; no hash comparison was run). The walk is a home-page smoke; the row's refusal path (a refused GRANT stops the install) is covered by the dev unit test, not walked live.
D-33 cleanup: deleted App inspire-c98-q456status, workspace folders c98q456status, inspire-c98-q456status (Shared) and c98q456statusr2walks. Installer and walk job runs (601316046936267, 379960662169329, 155322016622103) are one-time submit runs, left as history.
DONE 7dfc65bce
