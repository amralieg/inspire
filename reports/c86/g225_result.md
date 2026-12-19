# g225 result (REQ-225)

REQ-225 NOT-WALKABLE cbd61fded022cd130e55436895c0ed87e1d3419d (origin/dev, already satisfies the row; no code change). The row lists 22 Python suite failures from the 56e8356c1 era (v172, v168, v179, v162, v164, v166, v146, v148, v218). Evidence on origin/dev:
- Serverless my-aws, sha e9bb5490d, runs 1028482964330560, 9554606227377, 720050547510277 (devp04r6): v172, v168, v179, v148, v218, v166 green (16624 passed; the 41 reds are relay Connection refused, no Python 3.13, runner cwd, none in a REQ-225 file). Fix for the v166 double bind: 8d91497e4.
- v146, v162, v164 import psycopg and are skipped on the serverless image (REQ-1460), so proven locally on this Arclet with psycopg installed, at cbd61fded022cd130e55436895c0ed87e1d3419d, in groups of 3 files: v146_ai_reasoning 16 passed, v146_lakebase_build 122 passed; v162 app_blocks 126, target_kpi 46 passed 4 skipped, admin_usage+app_warehouse+v164_inside_inspire_spec 150, impact_kind+kept_records+kpi_filter 103, one_vibe_box+stake_words+inside_inspire_shell 74; v164 app_settings_decisions 14, settings_decisions 35, shell_asset_types+deploy+email 29 passed 1 skipped, fonts+lakebase+shell 35 passed 2 skipped. 0 failed. (One local-only first run failed on missing sqlglot/yaml in my venv; fixed by installing them, not a product issue.)
- Not walkable in the UI (python suite list). No App, job or schema created (D-33). Not worked on: node suites (REQ-1471 hold), serverless re-run of the psycopg files (REQ-1460).

DONE cbd61fded022cd130e55436895c0ed87e1d3419d
