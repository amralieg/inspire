REQ-288 ALREADY-ON-DEV 5a1aa683a (fb1f2d437 Recent changes on decision lists; f41871ba3 fail-first test, red on 7a60eef90): app/agent/agent/app_shell/web/test/entityMatching.test.mjs, rc2_work_drawer_undo.test.mjs, rc2_write_gate.test.mjs: 18 pass, 0 fail on origin/dev 13275e3df (after npm ci + npm run build in web/).
Covered: row Unmerge asks first and restores the pair (entityMatching L93, L354); drawer Unmerge in Work mode (rc2_work_drawer_undo); batch Undo from Recent changes after a bulk merge (entityMatching L251); repeat in-flight write joins (rc2_write_gate).
Not walked live (NOT-WALKED): no code change, dev unchanged. No apps, jobs or alerts created.
DONE 3fd2eafb4
