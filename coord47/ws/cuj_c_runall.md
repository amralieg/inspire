# WS-CUJ-C run_all results (20261208T111210Z)

Hook: `--sql-check label=SQL` (repeatable) is passed to every walk script as `--sql-check`; a script can run the same SQL and compare the number shown in the browser (REQ-461). Generated-App CUJs record `databricks apps get` status just before the walk.

Command: `python3.12 coord47/walk/cuj_c/run_all.py --only C01,C02,C19`; session 179667240474257831, run name C47 bakery walk, MVP session -, own MVPs -.

| CUJ | RAG | Job run | Results folder | App version | Detail |
|---|---|---|---|---|---|
| C47-CUJ-C01 | FAIL | 105624844766742 (FAILED) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c01_20261208T111221Z | v1.6.2-rc.7 | 30 rows; C01_pick desktop/light: product: console/4xx-5xx in this row; C01_pick desktop/dark: product: console/4xx-5xx in this row; C01_pick laptop/light: product: console/4xx-5xx in this row; generated App status before walk: - |
| C47-CUJ-C02 | PASS | 618530883349730 (SUCCESS) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c02_20261208T111516Z | v1.6.2-rc.7 | 48 rows; all PASS; generated App status before walk: - |
| C47-CUJ-C19 | PASS | 105624844766742 (FAILED) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c01_20261208T111221Z | v1.6.2-rc.7 | 18 rows; all PASS; generated App status before walk: - |
