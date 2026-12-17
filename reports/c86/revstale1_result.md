# revstale1 result (branch scratch/c98_revstale1 from scratch/c98_cired4 ac200ff7a)
v166_app_shell_boundary_test SHELL_ENTRY_POINTS ('_implement_app_check','shell_core.Shell.filters') APPROVE D-C98-1 stale-only: REQ-E2E-01 (02540d99b) moved the Shell.filters call into implement_served_pages, already listed as ("implement_served_pages","shell_core.Shell.filters"); removing a call site that no longer exists narrows the reviewed list, the set-equality assertions are unchanged; NOT RUN locally (no pytest on this Arclet), coordinator CI proves it
c92MissingTable500 (b) REJECT the only fix is changing the expected status 403 to the REQ-1410 (404e8f3f6) behaviour: an expected-value change; needs Amr's decision on which decided behaviour wins, or a product fix restoring 403
implementTableReads 403 body REJECT the only fix is adding REQ-406 (6b2cc3647) `permissions`/`request` fields to a deepEqual expected body: an expected-value change; alternative needing Amr: accept the decided-test update
personReads 403 bodies (2 tests) REJECT same as implementTableReads: deepEqual expected body change for REQ-406 fields
genie-repair test NOT REVIEWED time budget spent (a history search on the blob-less clone took ~20 min); next session reviews it
DONE 11c4e2b57a2d79a5908eadfb6a34c9a366b6a87e
