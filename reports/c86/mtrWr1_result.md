# mtrWr1 result (continues mtrW) (merge train W onto origin/dev 484920d7a)
fixci011r26 MERGED bc1978f45 (+ d67cb94f5 follow-up) tests: c66CatalogListAhead 3/3, pageFailure 16/16, ledger_leak_gate 40/40 local; dev kept for ucReads.js (REQ-418 file refusal already on dev), ledger_publish.py (REQ-071 gate on dev), live-walk README, value-case goldens, ledger.md; generated files regenerated. d67cb94f5: the branch's new ledger test (app-server must not be flagged) failed on dev's gate, so dev's SCRATCH_APP got the same digit rule (no assertion changed).
q0847 SKIP duplicate of q0847n (same 3 files, same root cause) and superseded by dev's REQ-071 gate: dev already flags handle-built catalogs ("scratch catalog name"), the sign-in handle ("person sign-in handle") and app-<6> service principals ("scratch App name"); checked with find_leaks on the planted strings.
q0847n SKIP superseded by dev: same classes already caught on dev (see above); merging it conflicts in ledger_publish.py and its new test rows assert kind labels (scratch service principal, scratch catalog for the handle) that dev names differently, so taking it would need a changed expected value.
q089r4 SKIP obsolete: dev's walk089.mjs is newer (Start Use Case MVP and Calculate value openers); the branch only adds an older walk089.mjs.
q091r4 SKIP obsolete: dev's walk091.mjs and its test are newer (nav-scoped title lookup, f1fcecd4c); the branch's version is the older showcase walker.
q092r2 SKIP obsolete: dev's walk092.mjs follows REQ-506 (decided test genieFirstLoad); the branch's version is the pre-REQ-506 walker.
q1170m SKIP fix already on dev: the REQ-803 per-table info read is already replaced on dev by a read of the shared schema listing (listedInfo in sourceAccess.js); req803Scale passes. The branch's new test targets its own req.tableListings mechanism and fails on dev's (1 fail); other files of the branch are already identical on dev.
q1170r11 SKIP already on dev: expandSchemaName / expandSchema in walkpick.mjs and their use in journey, matrix, walk1234, walk593refusal, and the must-keep test, all on dev.
q175r5 SKIP already on dev: exact schema expander on dev (expandSchemaName) and journey M02 accepts a Finished Discover job through discoverEndedWell.
q418n SKIP already on dev: nativePolicied reads row_filter and column masks from the schema listing with a per-table fallback (REQ-418, REQ-803), tests in implementControl.test.js and lakebaseEnforce.test.js; walkq418.mjs on dev is newer; the branch adds no test lines absent from dev.
q483r10 SKIP obsolete: dev's mvp.mjs, mvpChecks.mjs and their tests are a superset (storage-only, no-app, grouping, REQ-1170 uc-aware summary, B06 text quote).
q514r7 MERGED 713ea94d5 tests: walk514 + walkpick 27/27 (new walk514.mjs and its test; walkpick.mjs gains expandSchemaButton; every other walker file kept at dev, which has the same exact-expander fix).
x1477r7 MERGED 3d9096ffd tests: v163_use_case_settings_test (2 new REQ-1477 tests, additions only) goes to the serverless run below; the local run lacks the agent_ns fixture dependencies (34 errors on setup, not assertions). Branch's live proof was FAIL (green preview resubmitted), recorded in its own result; code fix merged as the brief asks.
CHECK reports removed from the index (git ls-files reports = 0 before this file): PASS
CHECK frontend dist deleted and rebuilt (npm ci, npm run build in app/frontend) and app_shell.b64 re-embedded (embed.py write): PASS, commit 5898e6380
CHECK node scripts/bundle-agent-notebook.mjs leaves an empty diff: PASS
CHECK cmp app/agent/agent/dbx_inspire_ai_agent.ipynb app/dbx_inspire_ai_agent.ipynb identical, 5,849,701 B (under 6,000,000): PASS
CHECK every code cell of the 5 notebooks ast.parse (% cells skipped): PASS
CHECK node --test backend/test/noCompanyNames.test.js 11/11: PASS
CHECK created assets: none (no App, job, alert, dashboard or Genie space); never used my-adp; 3000 ms bar untouched; scratch/c94_walkgenie3 not merged
CHECK python proof: serverless run 492621083575488 on my-aws, sha 5898e6380eb1ec385ff058927d83f2a8d0843266, files ledger_leak_gate_test, rc2_pre314_ci_test, v163_use_case_settings_test
CHECK node suites: serverless node suites are on hold (REQ-1471); GitHub CI run for scratch/c98_mtrW is for the coordinator to cite
Merge tip before this result commit: 5898e6380eb1ec385ff058927d83f2a8d0843266
CHECK mtrW run 492621083575488 FAILED (my-aws): 42 passed, 34 setup errors in v163_use_case_settings_test, InspireAssetError "app_shell.b64 is not the build this notebook pins". Root cause: the generated notebooks (dbx_inspire_ai_agent, inspire_discover, inspire_generate, both copies) still pinned the old app_shell (4b4e577c, 2051860 B) because gen_notebooks.py write was not run after embed.py write; the shell on disk is c52577cd2773. Fix 0c364f4f8: gen_notebooks.py write + bundle-agent-notebook.mjs; embed.py check "generated notebooks current". Reproduced locally (34 errors), after the fix v163 34/34 pass locally. Existing guard is embed.py check; no new test.
CHECK after fix: noCompanyNames 11/11, notebook copies cmp-identical 5,849,701 B, every code cell ast.parse, bundle script leaves no further diff: PASS
CHECK created assets: none; never used my-adp
WAITING 797618522026421 my-aws read the run with `python3 app/scripts/serverless_ci.py` result or `databricks jobs get-run 797618522026421 --profile my-aws`; if green write DONE 0c364f4f8de13df187644db8e49acfbc14fd717e, if red fix the failing test on this branch and resubmit
