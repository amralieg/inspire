# walk593d result (REQ-593 R03, REQ-1088)

Build: dev a35464e58 release v1.6.2-rc.1 files (the build walk593c walked; dev moved 3 commits since, none touch the picker or Start path), installed through the workspace installer (local_files=1) as scratch App inspire-c84-walk593d on my-gcp (installer run 431406126648877 SUCCESS; first run 1096383148063380 failed only on "App compute did not reach ACTIVE after 5 minutes").

## Diagnosis of the walk593c "No access" picker row
- The picker was not the failure. In all three walk593c runs (121675834483252, 792830091480805, 861821381382534) W03_data through W08_review PASSED, then journey.mjs revoked SELECT (state SUCCEEDED) and W09_launch FAILED: "no monitor URL after Start: /#/start" after 3 minutes. The walk593c result misread the W03 screenshot: it was taken after the revoke had landed, so "No access" was the true state.
- Where "No access" comes from: GET /api/tables/:catalog/:schema probes `SELECT * ... LIMIT 0` with the person's own token (app/backend/server.js:2091-2104, any error for the person is unreadable), then app/backend/lib/spCatalogs.js:170-173 marks it request:'person', which app/frontend/src/components/startWizard/CatalogGrid.jsx:24,29 shows as "No access". Same identity as the grant (walk SP application id; current_user() of its token = that id), so no identity mismatch.
- Not the fixnonadmin403 check: that brief covers the Build MVP / lakebase permission check in app/backend/implementRoutes.js; the picker uses the tables-route person probe above.
- Fixture trap fixed here: a SELECT granted on the catalog cannot be removed by `REVOKE SELECT ON TABLE` (no direct grant), so the fixture now grants SELECT per table; and each viewport revokes its own table (desktop revoked_orders, laptop revoked_shipments) so one walk's revoke cannot turn the other walk's picker row to "No access".

## Rows
