---
name: logfood-centralized-system-tables
description: "Billing and query history for test workspaces (my-uae) are read from logfood main.centralized_system_tables, not the workspace's own system tables"
metadata:
  node_type: memory
  type: reference
  originSessionId: 0dd0d424-90f2-4aa8-9732-f2c1cdefcdf5
  modified: 2026-11-12T08:35:41.456Z
---

For Inspire tag/usage evidence, don't ask for system-table grants on my-uae. Amr (2026-11-12): "you access the billing and data from logfood centralized_system_tables".

- Tables: `main.centralized_system_tables.billing_usage`, `query_history`, `lakeflow_jobs`, `lakeflow_job_run_timeline`, `compute_warehouses`, and others.
- Run via `--profile logfood` with `/api/2.0/sql/statements` (warehouse c6c6f1d39f7312f0 worked), filtering `workspace_id = '3642885996758754'` for my-uae.
- Verified 2026-11-12: JOBS and APPS rows carry `custom_tags['dbx_inspire_ai_usecase_id']`, `_session_id` and `_run_type`, so per-use-case DBUs are attributable. Billing lags by a few hours.

Related: [[inspire-tags-req079]]
