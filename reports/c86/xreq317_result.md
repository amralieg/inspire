# xreq317: REQ-317 (continues q317g7r3)
Step 1: origin/dev 3814bbfd0867647717c1fabdfbdd9ca5fd498cb9 already satisfies the row. No code change is needed. Earlier q317s (b8391daab) and q317n (1a73cf3a0) found the 45 failures were a venv without numpy, sqlglot and psycopg, not a code defect.
Re-verified on dev 3814bbfd0 in a fresh venv (pytest, pytest-timeout, numpy, sqlglot, duckdb, pandas, psycopg), from the repo root, at most 3 files per run. All pass:
v142_scd 62; v142_merge + v142_look + v130_frozen_pool_gate 101; v130_reference_notebooks + v130_genie_run_controls + v109_genie_instruction_crispness 41; v109_hallucination_validator + v120_elite_decision + v120_elite_dedup 108; v172_app_kpi_previous_run 26, v172_compare_text 6, v172_dashboard_render 2; v172_message_interpolation_gate + v198_curated_labels_and_gate_names + v198_kind_companions 73; v207_app_reads_after_build + v207_first_run_groups + v207_genie_code_model 28; v161_app_column_filters 63 (+2 skipped), v161_empty_schema 1, v161_genie_gates 45.
Not re-run: the other v207, v198, v161 and v120 files in the same version families (the row names the family, not exact files). The full suite is not shown green: q317g7r3 shards 2/4 to 4/4 had failures in unrelated relay/environment tests (loopback refused in the serverless sandbox, no Python 3.13, duckdb version), and shard 1/4 timed out twice. No fix made, none is a REQ-317 file.
Lines added/removed: src 0/0, tests 0/0 (result file only).
REQ-317 PASS 3814bbfd0 NOT-WALKABLE (test-only row, no UI surface; no App installed). The named test files pass on dev.
Created and left behind: no App, job, alert, dashboard, Genie space or schema.
DONE 60a32f9a6ec29f077d81e6711a19576e0f1e8569
