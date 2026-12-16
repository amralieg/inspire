# cleanup93 result (D-33)
Rule applied: delete only if name carries c<NN> with NN<93, age >=3h, no active run for the App SP. Jobs deleted only when created by the SP of a deleted App, >=3h old, not running. Inventory: cleanup93_inventory.tsv; per-item delete results: cleanup93_delete_log.tsv (all OK, no classifier denial).

| profile | type | deleted | kept | asked |
|---|---|---|---|---|
| my-uae | app | 7 | 32 | 0 |
| my-uae | job | 0 | 105 | 0 |
| my-uae | dashboard / genie | 0 | 8 / 129 | 0 |
| my-gcp | app | 25 | 28 | 0 |
| my-gcp | job | 85 | 37 | 0 |
| my-gcp | dashboard / genie | 0 | 4 / 25 | 0 |
| my-adp | app | 16 | 23 | 0 |
| my-adp | job | 35 | 56 | 0 |
| my-adp | genie | 0 | 14 | 0 |
| my-aws | app | 7 | 26 | 2 |
| my-aws | job | 15 | 39 | 0 |
| my-aws | dashboard / genie | 0 | 9 / 30 | 0 |

Alerts: none on any profile. Dashboards and Genie spaces: none carry a c<NN> name, so all kept (not deleted by the brief's rule).

## ASK
- my-aws Apps inspire-showcase-c38-fraud and inspire-showcase-c38-store (c38 but named showcase demos): `databricks apps delete <name> --profile my-aws` if Amr confirms they are not demos.
- Scratch schemas (e.g. _inspire_c47_* , walk_rc7* in inspire_kinds / inspire_kinds_rc7 on my-uae, similar on others) hold run data; not dropped (destructive on data). Scan: databricks schemas list <catalog> --profile <p>.

Kept deliberately: inspire-live-walk-sales (all profiles), Apps without c<NN>, c>=93 or <3h (e.g. c91), jobs of kept Apps, jobs with active runs.
Created by this run: none (no apps/jobs/alerts/dashboards/genie spaces).

DONE a82efd2af
