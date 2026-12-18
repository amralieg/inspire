# cr252 result (REQ-252)

REQ-252 ON-DEV (partial): implement_final_status already returned failed for an App or dashboard held or failed with an error text (dev, test app/agent/tests/unit/p63_unpublished_status_test.py, 19 passed on origin/dev before this change). A gap remained: implement_delivery counted a failed App with empty error, a still-building App and a missing App record as delivered, so the build ended ready with app_url None (red on origin/dev: 4 new cases failed).
APP c2cd72e2c agent: published outputs (app, dashboard) count as delivered only in state ready or ready_with_warnings; one site (implement_delivery) feeds implement_unpublished, implement_final_status and the delivery record (closing grep: 3 callers, all via it).
Tests: p63_unpublished_status_test.py extended with 4 must-fail cases (red on origin/dev) and 2 must-keep cases; with rc2_vibe_grouping_status_test.py and v220_build_honesty_test.py: 87 passed locally. noCompanyNames 11/11. Both notebooks cmp-identical, 5,899,964 B, cells ast.parse-clean, bundle current, gen_notebooks check current. Lines: src +3 -0, tests +19 -0 (excluding generated notebooks).
REQ-252 live walk NOT-WALKED (offline status logic; no UI change).
Created assets (D-33): none.
DONE c2cd72e2c
