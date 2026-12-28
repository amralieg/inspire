REQ-483 PASS-PENDING 1f47cb151 origin/dev already satisfies the row in code: Build is never disabled by app read access (fail-first test 7156319e8, fix 09f5438c6, fc6a47de1), owned tables granted with the person's permissions (7859d5c7d, 4c36f9b2d), wizard wording (eb7a4a633). Tests on dev: app/frontend/test/ui/buildNeverBlocked.ui.test.mjs, app/backend/test/fx69cGrantOrder.test.js. No code change needed; live walk pending.
Install: dry-run release v1.6.2-rc.9-dry built from 1f47cb151 (0 leak hits), scratch App inspire-c98-q483 on my-uae, catalog inspire_01, settings ~/rcset_q483.json, workspace folder c98q483.
D-33 cleanup owed: App inspire-c98-q483, workspace folder c98q483, installer job.
q483r1: installer run 814039587280878 SUCCESS on my-uae; App inspire-c98-q483 ACTIVE (build v1.6.2-rc.9-dry from 1f47cb151).
q483r1 fixture: table inspire_walk_uae2.q483_src.orders owned by the walk service principal; the App service principal's grants on that catalog revoked so it cannot read it.
q483r1 walk 1 (journey start, wizard to Discover launch): serverless run 24330806774262 on my-uae, results folder /Workspace/Users/amr.ali@databricks.com/walks/q483r1_20261218T083743Z.
D-33 cleanup owed: App inspire-c98-q483, workspace folder c98q483, installer job, schema inspire_walk_uae2.q483_src, walk folder q483r1_*.
WAITING 24330806774262 my-uae export the results folder, read results.json: if the wizard reached Discover launch, wait for the first use case and run mvp.mjs --session <id> at both viewports; record PASS/FAIL rows; then clean up and DONE
