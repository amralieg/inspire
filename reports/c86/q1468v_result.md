# q1468v: REQ-1468 revoke vs the install catalog in schema mode

Code-path review (dev 3f3ff4b92, revoke from 8de38ad72), live run still to come:
- Schema mode gives the App's principal on the install catalog only USE CATALOG, BROWSE and CREATE SCHEMA (`_schema_mode_access`) plus the read grants and CREATE SCHEMA (`_grant_data_catalogs`), all explicit, and they run before `_revoke_stale_writes`. The revoke names only MODIFY, MANAGE and ALL PRIVILEGES, so none of them is taken back.
- `_new_apps_probe` asks MANAGE only on a non-customer catalog (`_customer_catalog` is true in schema mode and when the catalog is a picked data catalog); it needs USE CATALOG and CREATE SCHEMA, which stay explicit.
- Result schemas are created by the App's principal, so it owns them and shares them as owner; the owner needs no catalog MANAGE. The install schema's own rows are skipped by `_stale_write_revokes`.
- `/api/run/check` (`writeGuardRefusal`) refuses a run while the App holds a write privilege on a source and already skips the install catalog and schema, so it never needs the right the revoke takes away.

REQ-1468 SAFE (static) pending live run
WAITING build
