# Objects created for the rc.7 walk (my-uae)

Created 2026-11-10 on the coordinator's decision. Nothing else was created.

| Object | Type | Created by | Command | Grants |
|---|---|---|---|---|
| `inspire_kinds.walk_rc7` | schema | kwalk, owner <AMR_EMAIL> | `databricks schemas create walk_rc7 inspire_kinds` | none beyond owner |
| `inspire_kinds.walk_rc7.walk_multibrand_sales` | table (CTAS) | kwalk | `create_walk_sources.sql` with WALK_CATALOG.WALK_SCHEMA = inspire_kinds.walk_rc7 | none beyond owner |
| `inspire_kinds.walk_rc7_access` | schema | kwalk, owner <AMR_EMAIL> | `databricks schemas create walk_rc7_access inspire_kinds` | none beyond owner |
| `inspire_kinds.walk_rc7_access.walk_denied` | table (CTAS) | kwalk | `CREATE TABLE ... AS SELECT franchiseID, name, country FROM samples.bakehouse.sales_franchises` | none beyond owner |

## Checks after creation

- `walk_multibrand_sales`: 3,333 rows, 76 Golden Crumbs rows, 6 currencies (AUD 419, CAD 58, EUR 285, JPY 1,387, SEK 60, USD 1,124), no UNKNOWN.
- `walk_denied`: 48 rows.
- No grants on either schema or table, so the App service principal has no read access. This is the G7 "cannot read" state.

## Cleanup

Drop in this order: `inspire_kinds.walk_rc7_access.walk_denied`, `inspire_kinds.walk_rc7_access`, `inspire_kinds.walk_rc7.walk_multibrand_sales`, `inspire_kinds.walk_rc7`. Check each one by name before dropping.

## Not created

- No grants were added. The G7 grant and revoke steps are part of the live walk (REQ-039 to 042), not setup.
- No Discover run, MVP build, or App deploy was started.
