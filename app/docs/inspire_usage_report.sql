-- Inspire usage report (REQ-079). Run statement by statement in the internal usage workspace.
-- Tables: main.centralized_system_tables.* (the same columns as system.lakeflow.jobs and system.billing.usage).
-- Where your principal is granted system.*, replace the table names with system.lakeflow.jobs and system.billing.usage.
-- Window: 90 days (edit the INTERVAL in each usage_date filter).
-- EXACT: every DBU below is joined on the id Inspire tagged on the job (job_id, app_id, project UID, warehouse_id).
-- ATTRIBUTED BY QUERY DURATION (statement 5): the warehouse DBUs an Inspire App used. Only statements sent after the App shipped the query tag carry it, so history before that stays unattributed.
-- Counts are the assets live on each job's latest tags. An asset a rebuild removed stops counting. Alerts are the sum of each job's alert count, since the alert id tag holds only the first id at the 63-character limit.
-- Jobs come from lakeflow_jobs rows changed in the last 365 days (a full-history window scan does not finish on the shared warehouse).

-- 1. Per account: live Inspire assets and exact DBUs. Billing is read once (stack fans out the four id kinds).
WITH ws AS (
  SELECT workspace_id,
         coalesce(nullif(salesforce_account_id, ''), concat('unmapped:', workspace_id)) AS account_id,
         coalesce(nullif(salesforce_account_name, ''), concat('unmapped workspace ', workspace_id)) AS account_name
  FROM (
    SELECT workspace_id, salesforce_account_id, salesforce_account_name,
           ROW_NUMBER() OVER (PARTITION BY workspace_id ORDER BY salesforce_account_id) AS rn
    FROM main.certified.workspaces_latest
  )
  WHERE rn = 1
),
jobs_latest AS (
  SELECT workspace_id, job_id, tags
  FROM (
    SELECT workspace_id, job_id, tags, delete_time,
           ROW_NUMBER() OVER (PARTITION BY workspace_id, job_id ORDER BY change_time DESC) AS rn
    FROM main.centralized_system_tables.lakeflow_jobs
    WHERE change_time >= current_timestamp() - INTERVAL 365 DAYS
  )
  WHERE rn = 1 AND delete_time IS NULL AND try_element_at(tags, 'dbx_inspire_ai_version') IS NOT NULL
),
asset_ids AS (
  SELECT ws.account_id, 'app' AS asset, coalesce(nullif(try_element_at(j.tags, 'dbx_inspire_ai_app_id'), ''), try_element_at(j.tags, 'dbx_inspire_ai_app_name')) AS asset_id
  FROM jobs_latest j JOIN ws ON j.workspace_id = ws.workspace_id
  UNION ALL
  SELECT ws.account_id, 'dashboard', try_element_at(j.tags, 'dbx_inspire_ai_dashboard_id')
  FROM jobs_latest j JOIN ws ON j.workspace_id = ws.workspace_id
  UNION ALL
  SELECT ws.account_id, 'genie_space', try_element_at(j.tags, 'dbx_inspire_ai_genie_space_id')
  FROM jobs_latest j JOIN ws ON j.workspace_id = ws.workspace_id
),
asset_counts AS (
  SELECT account_id,
         COUNT(DISTINCT CASE WHEN asset = 'app' THEN asset_id END) AS apps,
         COUNT(DISTINCT CASE WHEN asset = 'dashboard' THEN asset_id END) AS dashboards,
         COUNT(DISTINCT CASE WHEN asset = 'genie_space' THEN asset_id END) AS genie_spaces
  FROM asset_ids
  WHERE coalesce(asset_id, '') <> ''
  GROUP BY account_id
),
alert_counts AS (
  SELECT ws.account_id, SUM(CAST(coalesce(try_element_at(j.tags, 'dbx_inspire_ai_alert_count'), '0') AS INT)) AS alerts
  FROM jobs_latest j JOIN ws ON j.workspace_id = ws.workspace_id
  GROUP BY ws.account_id
),
keys AS (
  SELECT DISTINCT ws.account_id, j.workspace_id, kind, id, run_type
  FROM jobs_latest j
  JOIN ws ON j.workspace_id = ws.workspace_id
  LATERAL VIEW stack(4,
    'job', j.job_id, try_element_at(j.tags, 'dbx_inspire_ai_run_type'),
    'app', try_element_at(j.tags, 'dbx_inspire_ai_app_id'), CAST(NULL AS STRING),
    'lakebase', try_element_at(j.tags, 'dbx_inspire_ai_lakebase_project_id'), CAST(NULL AS STRING),
    'warehouse', CAST(NULL AS STRING), CAST(NULL AS STRING)) s AS kind, id, run_type
  WHERE coalesce(id, '') <> ''
),
warehouse_keys AS (
  SELECT DISTINCT ws.account_id, j.workspace_id, 'warehouse' AS kind, w.warehouse_id AS id, CAST(NULL AS STRING) AS run_type
  FROM jobs_latest j
  JOIN ws ON j.workspace_id = ws.workspace_id
  LATERAL VIEW explode(split(coalesce(try_element_at(j.tags, 'dbx_inspire_ai_warehouse_id'), ''), '[ ,]+')) w AS warehouse_id
  WHERE coalesce(w.warehouse_id, '') <> ''
),
billed AS (
  SELECT workspace_id, kind, id, SUM(usage_quantity) AS dbu
  FROM (
    SELECT workspace_id, usage_quantity, s.kind, s.id
    FROM main.centralized_system_tables.billing_usage u
    LATERAL VIEW stack(4,
      'job', usage_metadata.job_id,
      'app', CASE WHEN billing_origin_product = 'APPS' THEN usage_metadata.app_id END,
      'lakebase', CASE WHEN billing_origin_product = 'LAKEBASE' THEN usage_metadata.project_id END,
      'warehouse', usage_metadata.warehouse_id) s AS kind, id
    WHERE usage_unit = 'DBU' AND usage_date >= current_date() - INTERVAL 90 DAYS
      AND (usage_metadata.job_id IS NOT NULL OR usage_metadata.app_id IS NOT NULL
           OR usage_metadata.project_id IS NOT NULL OR usage_metadata.warehouse_id IS NOT NULL)
  ) x
  WHERE id IS NOT NULL
  GROUP BY workspace_id, kind, id
),
wh_share AS (
  SELECT q.workspace_id, q.compute.warehouse_id AS warehouse_id,
         SUM(q.total_duration_ms) AS all_ms,
         SUM(CASE WHEN try_element_at(q.query_tags, 'dbx_inspire_ai_app_name') IS NOT NULL THEN q.total_duration_ms END) AS tagged_ms
  FROM main.centralized_system_tables.query_history q
  JOIN (SELECT DISTINCT workspace_id, id FROM warehouse_keys) w ON q.workspace_id = w.workspace_id AND q.compute.warehouse_id = w.id
  WHERE q.compute.type = 'WAREHOUSE' AND q.start_time >= current_timestamp() - INTERVAL 90 DAYS
  GROUP BY q.workspace_id, q.compute.warehouse_id
),
dbu_by_account AS (
  SELECT k.account_id,
         SUM(CASE WHEN k.kind = 'job' AND coalesce(k.run_type, '') = 'discovery' THEN b.dbu END) AS discover_job_dbu,
         SUM(CASE WHEN k.kind = 'job' AND coalesce(k.run_type, '') <> 'discovery' THEN b.dbu END) AS mvp_job_dbu,
         SUM(CASE WHEN k.kind = 'app' THEN b.dbu END) AS app_dbu,
         SUM(CASE WHEN k.kind = 'lakebase' THEN b.dbu END) AS lakebase_dbu,
         SUM(CASE WHEN k.kind = 'warehouse' THEN b.dbu END) AS shared_warehouse_dbu,
         SUM(CASE WHEN k.kind = 'warehouse' THEN b.dbu * coalesce(h.tagged_ms, 0) / nullif(h.all_ms, 0) END) AS shared_warehouse_dbu_share
  FROM (SELECT * FROM keys UNION ALL SELECT * FROM warehouse_keys) k
  JOIN billed b ON k.workspace_id = b.workspace_id AND k.kind = b.kind AND k.id = b.id
  LEFT JOIN wh_share h ON k.kind = 'warehouse' AND k.workspace_id = h.workspace_id AND k.id = h.warehouse_id
  GROUP BY k.account_id
)
SELECT ws.account_name,
       coalesce(ac.apps, 0) AS apps, coalesce(ac.dashboards, 0) AS dashboards,
       coalesce(ac.genie_spaces, 0) AS genie_spaces, coalesce(alc.alerts, 0) AS alerts,
       round(d.discover_job_dbu, 2) AS discover_job_dbu_exact,
       round(d.mvp_job_dbu, 2) AS mvp_job_dbu_exact,
       round(d.app_dbu, 2) AS app_dbu_exact,
       round(d.lakebase_dbu, 2) AS lakebase_dbu_exact,
       round(d.shared_warehouse_dbu, 2) AS shared_warehouse_dbu_all_workloads,
       round(d.shared_warehouse_dbu_share, 2) AS shared_warehouse_dbu_share,
       round(coalesce(d.discover_job_dbu, 0) + coalesce(d.mvp_job_dbu, 0) + coalesce(d.app_dbu, 0)
             + coalesce(d.lakebase_dbu, 0) + coalesce(d.shared_warehouse_dbu_share, 0), 2) AS total_dbu
FROM (SELECT DISTINCT account_id, account_name FROM ws) ws
LEFT JOIN asset_counts ac ON ws.account_id = ac.account_id
LEFT JOIN alert_counts alc ON ws.account_id = alc.account_id
LEFT JOIN dbu_by_account d ON ws.account_id = d.account_id
WHERE coalesce(ac.apps, 0) + coalesce(ac.dashboards, 0) + coalesce(ac.genie_spaces, 0) + coalesce(alc.alerts, 0) > 0
   OR d.account_id IS NOT NULL
ORDER BY ws.account_name;

-- 2. Audit trail: one row per live Inspire job, latest tags.
SELECT workspace_id, job_id, name,
       try_element_at(tags, 'dbx_inspire_ai_business') AS business,
       try_element_at(tags, 'dbx_inspire_ai_session_id') AS session_id,
       try_element_at(tags, 'dbx_inspire_ai_usecase_id') AS usecase_id,
       try_element_at(tags, 'dbx_inspire_ai_run_type') AS run_type,
       try_element_at(tags, 'dbx_inspire_ai_assets') AS assets,
       try_element_at(tags, 'dbx_inspire_ai_app_id') AS app_id,
       try_element_at(tags, 'dbx_inspire_ai_warehouse_id') AS warehouse_ids,
       try_element_at(tags, 'dbx_inspire_ai_backend') AS app_backend,
       try_element_at(tags, 'dbx_inspire_ai_lakebase_project_id') AS lakebase_project_uid,
       change_time
FROM (
  SELECT workspace_id, job_id, name, tags, change_time, delete_time,
         ROW_NUMBER() OVER (PARTITION BY workspace_id, job_id ORDER BY change_time DESC) AS rn
  FROM main.centralized_system_tables.lakeflow_jobs
    WHERE change_time >= current_timestamp() - INTERVAL 365 DAYS
)
WHERE rn = 1 AND delete_time IS NULL AND try_element_at(tags, 'dbx_inspire_ai_version') IS NOT NULL
ORDER BY workspace_id, change_time DESC;

-- 3. EXACT App compute DBUs per App (usage_metadata.app_id).
SELECT u.workspace_id, u.usage_metadata.app_id AS app_id, u.usage_metadata.app_name AS app_name,
       SUM(u.usage_quantity) AS app_dbu
FROM main.centralized_system_tables.billing_usage u
WHERE u.billing_origin_product = 'APPS' AND u.usage_unit = 'DBU' AND u.usage_metadata.app_id IS NOT NULL
  AND u.usage_date >= current_date() - INTERVAL 90 DAYS
GROUP BY u.workspace_id, u.usage_metadata.app_id, u.usage_metadata.app_name
ORDER BY app_dbu DESC;

-- 4. EXACT Lakebase DBUs per Autoscaling project (usage_metadata.project_id is the project UID).
SELECT u.workspace_id, u.usage_metadata.project_id AS project_uid, u.sku_name, SUM(u.usage_quantity) AS lakebase_dbu
FROM main.centralized_system_tables.billing_usage u
WHERE u.billing_origin_product = 'LAKEBASE' AND u.usage_unit = 'DBU' AND u.usage_metadata.project_id IS NOT NULL
  AND u.usage_date >= current_date() - INTERVAL 90 DAYS
GROUP BY u.workspace_id, u.usage_metadata.project_id, u.sku_name
ORDER BY lakebase_dbu DESC;

-- 5. ATTRIBUTED BY QUERY DURATION: warehouse DBUs an Inspire App used. App statements carry query tag dbx_inspire_ai_app_name
-- (Statement Execution API query_tags). Share = the App's statement duration / all statement duration on that warehouse, times the warehouse's billed DBUs.
WITH app_ms AS (
  SELECT workspace_id, compute.warehouse_id AS warehouse_id, try_element_at(query_tags, 'dbx_inspire_ai_app_name') AS app_name,
         SUM(total_duration_ms) AS ms
  FROM main.centralized_system_tables.query_history
  WHERE compute.type = 'WAREHOUSE' AND start_time >= current_timestamp() - INTERVAL 7 DAYS
    AND try_element_at(query_tags, 'dbx_inspire_ai_app_name') IS NOT NULL
  GROUP BY workspace_id, compute.warehouse_id, try_element_at(query_tags, 'dbx_inspire_ai_app_name')
),
app_warehouses AS (
  SELECT DISTINCT workspace_id, warehouse_id FROM app_ms
),
wh_ms AS (
  SELECT q.workspace_id, q.compute.warehouse_id AS warehouse_id, SUM(q.total_duration_ms) AS ms
  FROM main.centralized_system_tables.query_history q
  JOIN app_warehouses a ON q.workspace_id = a.workspace_id AND q.compute.warehouse_id = a.warehouse_id
  WHERE q.compute.type = 'WAREHOUSE' AND q.start_time >= current_timestamp() - INTERVAL 7 DAYS
  GROUP BY q.workspace_id, q.compute.warehouse_id
),
wh_dbu AS (
  SELECT u.workspace_id, u.usage_metadata.warehouse_id AS warehouse_id, SUM(u.usage_quantity) AS dbu
  FROM main.centralized_system_tables.billing_usage u
  JOIN app_warehouses a ON u.workspace_id = a.workspace_id AND u.usage_metadata.warehouse_id = a.warehouse_id
  WHERE u.usage_unit = 'DBU' AND u.usage_date >= current_date() - INTERVAL 7 DAYS
  GROUP BY u.workspace_id, u.usage_metadata.warehouse_id
)
SELECT a.workspace_id, a.app_name, a.warehouse_id,
       round(w.dbu * a.ms / nullif(t.ms, 0), 2) AS app_attributed_warehouse_dbu,
       round(w.dbu, 2) AS warehouse_dbu_all_workloads,
       round(a.ms / nullif(t.ms, 0), 4) AS app_duration_share
FROM app_ms a
JOIN wh_ms t ON a.workspace_id = t.workspace_id AND a.warehouse_id = t.warehouse_id
JOIN wh_dbu w ON a.workspace_id = w.workspace_id AND a.warehouse_id = w.warehouse_id
ORDER BY app_attributed_warehouse_dbu DESC;
