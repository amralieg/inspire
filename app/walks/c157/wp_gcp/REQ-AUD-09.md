# REQ-AUD-09 installer end to end: tables, discovery, MVP, uninstall
Symptom: final-cut journey not walked end to end; full-app uninstall not named (duplicate of REQ-515 journey).
1. lifecycle.mjs via submit_walk.py with --tables TABLES --database FIX_CATALOG.FIX_SCHEMA --warehouse WAREHOUSE --app-sp APP_SP.
2. Steps L01..L07: install check, discovery run, goals met, build and jobs, vibe change, App still works, uninstall.
Expected: every step green; after uninstall the App, jobs, Genie space, dashboards and alerts it made are gone.
Evidence: lifecycle results.json per step, walk_teardown list before and after, walk.log.
