REQ-288 ALREADY-ON-DEV 5a1aa683a (fb1f2d437 Recent changes on decision lists; f41871ba3 fail-first test, red on 7a60eef90): app/agent/agent/app_shell/web/test/entityMatching.test.mjs, rc2_work_drawer_undo.test.mjs, rc2_write_gate.test.mjs: 18 pass, 0 fail on origin/dev 6e18ce464 (npm ci + npm run build in web/); app/backend/test/noCompanyNames.test.js 11 pass, 0 fail.
Covered: row Unmerge asks first and restores the pair; drawer Unmerge in Work mode; batch Undo from Recent changes after a bulk merge; repeat in-flight write joins.
Not walked live (NOT-WALKED): no code change, no agent or UI change, so no notebook or build regeneration. No apps, jobs or alerts created.
Re-verified in session cr288dr1 on origin/dev 6e18ce464: entityMatching + rc2_work_drawer_undo + rc2_write_gate 18 pass, 0 fail (Playwright pointed at system Chrome); noCompanyNames 11 pass, 0 fail. No code change, no new apps, jobs or alerts.
DONE 290a4eff1
