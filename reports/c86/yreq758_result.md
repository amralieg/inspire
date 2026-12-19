# yreq758 result (REQ-758)
REQ-758 FIXED scratch/c98_yreq758 the four least-privilege persona service principals exist on my-gcp (ids 214396960780209 installer, 216449003114648 creator, 216325293082974 runner, 216172486664398 viewer; entitlements workspace-access and databricks-sql-access only, no admin, no cluster-create), created in c104w47r2 and re-read live in this session; the exact `databricks` commands are now in app/docs/testing/persona_service_principals.md. No product code changed: 0 src lines, 0 test lines, 22 doc lines added, 0 removed.
REQ-758 NOT-WALKABLE the row is a provisioning ask (create SPs or give the commands), not a UI or run behaviour; both parts are delivered. Persona list is derived from REQ-597 because the repo does not define it.
D-33: created no App, job, alert, dashboard or Genie space in this session. The four SPs are the deliverable and stay.
DONE 23a5a4190
