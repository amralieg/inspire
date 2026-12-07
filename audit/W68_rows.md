# W68 ledger audit (base 6e5263f0a). Static read of code and test names; no suite was run except the REQ-237 files.

id | verdict | src | test | note
---|---|---|---|---
REQ-200 | MET (NEEDS-LIVE) | agent/agent/inspire_lib.py implement_final_status ~33509 | p63_unpublished_status_test.py::test_an_unpublished_app_is_failed_and_a_published_app_with_warnings_stays_ready_with_warnings | unpublished App ends failed (D-INCOMPLETE); page-id leak is REQ-237
REQ-217 | MET (NEEDS-LIVE) | frontend/src/components/PermissionHost.jsx:5 | frontend/test/permissionBus.test.mjs "two hosts ... never stack" | no test asserts exactly one dialog on the Build route; live: Close within 10 s
REQ-220 | MET (NEEDS-LIVE) | PermissionHost.jsx:8, lib/permissionBus.js:117 | permissionBus.test.mjs, ui/grantListKey.test.mjs | no rendered required+optional on load test
REQ-231 | NEEDS-LIVE | backend/lib/implementControl.js:238 | p59_overran_order_test.py, p57_cancel_trail_test.py | acceptance: N06-U01 end to end never reads "Run cancelled by user"
REQ-234 | MET (NEEDS-LIVE) | backend/lib/inspireJobParams.js:10, Header.jsx:51 | backend/test/releaseLabel.test.js, ui/releaseTag.ui.test.mjs | live on a tagged rc install
REQ-237 | PARTIAL -> BUILT | inspire_lib.py implement_status_error (+IMPLEMENT_STATUS_PAGE_RE) | tests/unit/w68_req237_failed_page_id_test.py | failed-build path leaked "page n06_u01"
REQ-240 | MET (NEEDS-LIVE) | lib/implementWizard.js:3189 | ui/p59MissingSourcePick.ui.test.mjs | fixture uses table-gone, no catalog-gone test case
REQ-249 | MET (NEEDS-LIVE) | app_shell/result_history.txt:291,4592 | req249_python_repr_guard_test.py | live rebuild of scratch App
REQ-250 | MET (NEEDS-LIVE, HANDOFF) | inspire_lib.py:29540,34580 | rc2_fix_app_fit_companions_test.py, fx71_segment_companions_test.py | live N06-U01 publish
REQ-252 | MET | inspire_lib.py:33509 | p63_unpublished_status_test.py | "ready_with_warnings" wording superseded by D-INCOMPLETE (failed)
REQ-256 | MET via REQ-669 (owner to confirm) | backend/lib/sourceAccess.js:146 | ui/implementAppRead.ui.test.mjs samples notice | build copies samples; "reuse Launch Copy into" not used
REQ-260 | PARTIAL | inspire_lib.py:33462 implement_status_error | p70_status_plain_test.py | Details-panel/run-text producers (inspire_unreadable_text, implement_lakebase_schema_denied) unproven; NOT built
REQ-264 | MET (NEEDS-LIVE, HANDOFF) | result_history.txt:334, shell_facts.py:149 | rc2_fix_segment_companion_test.py | live rerun N06-U01; page-id wording covered by REQ-237
REQ-269 | MET (NEEDS-LIVE) | app_shell/server/shell_agent.py:873,903 | req269_genie_sample_scope_test.py | live Genie ask
REQ-296 | MET | backend/lib/inspireImplement.js:4122 | backend/test/audienceSentence.test.js | -
REQ-297 | MET (NEEDS-LIVE) | app_shell/web/src/zeroState.js:15 | zeroRunReason.test.mjs, p87_zero_run_reason_test.py | confirm rebuilt bundle
REQ-300 | MET (NEEDS-LIVE) | PermissionRequired.jsx:14,179; permissionBus.js:81 | ui/permissionDialogCopy.ui.test.mjs | stale "Ask your workspace admin" string at backend/implementRoutes.js:379 (route message)
REQ-311 | MET (NEEDS-LIVE) | backend/lib/accessRequest.js, server.js:2658 | accessRequest.test.js | live send as the person
REQ-313 | PARTIAL | PermissionRequired.jsx, permissionError.js:84 | accessSweep.test.js FAMILIES | no test rows for Discover/Lakebase; Agentic part superseded by D-NOAGENT; NOT built
REQ-314 | MET | permissionError.js:84, implementRoutes.js:1180 | accessSweep.test.js group-counts 403 | -
REQ-315 | MET | accessRequest.js:92 | accessRequest.test.js REQ-315 | -
REQ-326 | PARTIAL | inspire_lib.py:33245,5069,66160 | rc2_busy_retry_test.py | Genie/REST/model retries covered; SQL and App-deploy busy path has no test; busy rounds bounded at 3; NOT built
REQ-331 | MET (NEEDS-LIVE) | inspire_lib.py:19857-19931 | rc2_choice_guard_test.py | -
REQ-334 | MET (NEEDS-LIVE) | installer/inspire_setup.py:639 | installer/test/test_setup.py AppScopesTest | no test asserts the log line absent
REQ-337 | MET (NEEDS-LIVE) | inspire_lib.py:6025 | f13_reask_format_test.py | live model answer
REQ-346 | MET | inspire_lib.py:19857 | rc2_choice_guard_test.py method-only repair passes | -
REQ-350 | MET-by-audit not verified (ledger row text is the Agent link hidden; AGENT_PAGE_SHOWN=false per row); NEEDS-LIVE | n/a | agentHidden tests per ledger | not re-proven in this pass
REQ-394 | MET (NEEDS-LIVE) | frontend/src/lib/tableRelationships.js:76 | relationshipsReverse.test.mjs, ui/relationshipsSection.ui.test.mjs | -
REQ-406 | MET (RfA landing NEEDS-LIVE) | PermissionRequired.jsx:57-131 | ui/accessRequest.ui.test.mjs | test name defined twice (:40,:58)
REQ-407 | MET | PermissionRequired.jsx:171-175 | ui/permissionDialog.ui.test.mjs | -
REQ-408 | NOT MET (reversed by SEC-01 W3 64d31b7a6) | backend/lib/permissions.js:5; grantScope.js coarseGrants unused at runtime | permissions.test.js asserts table-level | CONTRADICTION: needs coordinator decision (SEC-01/REQ-518/546 vs REQ-408); NOT built
REQ-409 | SUPERSEDED by REQ-418 / D-RUNAS-4B | backend/server.js:535 | spIdentity.test.js | -
REQ-415 | MET (error texts NEEDS-LIVE) | app_shell/server/shell_build.py:442 | req415_ai_function_probe_test.py | -
REQ-419 | MET | inspire_lib.py:45567 | req419_build_elite_evidence_test.py | -
REQ-420 | PARTIAL | installer/inspire_setup.py:1931 | installer/test/test_read_catalogs.py DroppedCatalogRevokeTest | revoke only when widget 98 = Yes (default keep); ask implies default revoke; needs owner decision; NOT built
REQ-422 | MET (NEEDS-LIVE enforced workspace) | inspire_lib.py:1247 | req422_unity_gateway_names_test.py | -
REQ-423 | MET | backend/lib/modelAccess.js | modelAccessWorlds.test.js | one fixture, three consumers
REQ-424 | MET (NEEDS-LIVE) | server.js:2441, installer/inspire_setup.py:447 | test_model_access_worlds.py | installer reads App's check route rather than calling the model itself
REQ-425 | NEEDS-LIVE (ops task) | none | none | turn on Enforce Unity Gateway on scratch workspace
REQ-427 | MET (Yes/No); DBU half SUPERSEDED by REQ-459 | frontend/src/lib/useCaseAssets.js:5 | ui/useCaseAssets.test.mjs | update acceptance text
REQ-441 | PARTIAL (NEEDS-LIVE) | pages/ResultsPage.jsx:831, lib/valueBulk.js | valueBulk.test.mjs, ui/req512BulkActions.ui.test.mjs | no per-row Retry button found in bulk progress UI (failed rows carry message; final flag decides retry); UI build needs a browser; NOT built

Counts: MET 24 (most also NEEDS-LIVE), PARTIAL 5 (237 built; 260, 313, 326, 420, 441 not: counted 6 incl. 237), NOT MET 1 (408), SUPERSEDED 1 (409), NEEDS-LIVE-only 3 (231, 425, 350).

Commits: REQ-237 -> 4b3d9ed81. fail: `FAILED tests/unit/w68_req237_failed_page_id_test.py::test_a_failed_app_fit_error_never_shows_a_page_id; 1 failed, 1 passed`. pass: `26 passed` (new file + p70_status_plain_test.py + rc2_fix_page_copy_test.py), after local `gen_notebooks.py write` (notebooks not committed; coordinator regen at merge needed).
Not built (list): REQ-260, 313, 326, 420, 441 (code-fixable; see notes), 408 (decision).
