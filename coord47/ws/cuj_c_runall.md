# WS-CUJ-C run_all results (20261208T123229Z)

Hook: `--sql-check label=SQL` (repeatable) is passed to every walk script as `--sql-check`; a script can run the same SQL and compare the number shown in the browser (REQ-461). Generated-App CUJs record `databricks apps get` status just before the walk.

Command: `python3.12 coord47/walk/cuj_c/run_all.py --only C01,C02,C19,C20`; session 179667240474257831, run name C47 bakery walk, MVP session -, own MVPs c47c_<name>.

| CUJ | RAG | Job run | Results folder | App version | Detail |
|---|---|---|---|---|---|
| C47-CUJ-C01 | AMBER | 1026353880544821 (SUCCESS) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c01_20261208T123657Z | v1.6.2-rc.7  | 30 rows; C01_buildtab desktop/light: no card state (Build, Rebuild, Open MVP, building) shown; C01_buildtab desktop/dark: no card state (Build, Rebuild, Open MVP, building) shown; C01_buildtab laptop/light: no card state (Build, Rebuild, Open MVP, building) shown; generated App status before walk: - |
| C47-CUJ-C02 | PASS | 945712555517379 (SUCCESS) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c02_20261208T134241Z | v1.6.2-rc.7  | 48 rows; all PASS; generated App status before walk: - |
| C47-CUJ-C19 | PASS | 1026353880544821 (SUCCESS) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c01_20261208T123657Z | v1.6.2-rc.7  | 18 rows; all PASS; generated App status before walk: - |
| C47-CUJ-C20 | AMBER | 12300925739131 (SUCCESS) | /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_all_c20_20261208T135118Z | v1.6.2-rc.7  | 36 rows; C20_01_review desktop/light: FALLBACK hash route (no run link found from Get Started); C20_01_review desktop/dark: FALLBACK hash route (no run link found from Get Started); C20_01_review laptop/light: FALLBACK hash route (no run link found from Get Started); generated App status before walk: - |
