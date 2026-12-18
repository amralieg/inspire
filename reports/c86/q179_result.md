REQ-179 NOT-WALKABLE scratch/c98_q179 (base origin/dev c9bb11549) No code change made; row is a one-time integration-recovery task, not a defect reproducible on dev.
Evidence on origin/dev c9bb11549: git log --grep REQ-179 finds 0 commits; ledger line 486 is the only mention (no test, doc or code references it).
Evidence: the recovery commit named in the row (rc2/int2 7e621d876) is not an object in the local mirror or origin/dev; a2195c659 is an ancestor of dev.
Evidence: notebook gates on dev pass: cmp app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb identical; node scripts/bundle-agent-notebook.mjs leaves no diff; noCompanyNames.test.js 11/11 pass.
Not verified: the row's acceptance ("every in-scope feature survives joint tests and final live walk") is a whole-product claim with no single UI check; no fail-first test is possible, no scratch App was installed, nothing to delete (D-33).
Coordinator decision needed: close REQ-179 as superseded by later merges to dev (no row id identified as the superseder), or point to a specific lane/feature list to line-presence check.
DONE 854f49dae
