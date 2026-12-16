# live_walk: Playwright walks of an installed App on Databricks serverless
- Runs as a serverless job (environment version 4; v2 lacks the t64 libraries Chromium needs) as a walk service principal.
- `walk_job.py` reads secret scope `inspire_walk` (keys `client_id`, `client_secret`), mints an OAuth token, passes it only by env (`WALK_TOKEN`), scrubs logs.
- `walk_task.sh` installs node and Playwright Chromium with no root, then runs one walk script from this folder.
- `walklib.mjs`: viewports (desktop 1440x900, laptop 1280x800, wide, phone), themes, console/page/4xx-5xx capture, `mark`/`since` per row.
- Walks: `smoke.mjs` (home, all viewports and themes), `journey.mjs --phase start --tables c.s.t1,c.s.t2 [--ttfuc]` (wizard to Discover launch, time to first use case) then `--phase review --session ID [--wait]`, `journey_docs.mjs --session ID` (generate and download every document kind), `matrix.mjs --session ID --tables ...` (read-only screens in 6 cells). Name shots by row id.
- Fixture tables (C93-W03-PICK-TIMEOUT): the Data step shows a checkbox only for a table both the walk SP (the signed-in person) and the App SP can read, so grant BOTH `USE SCHEMA` and `SELECT` on the fixture schema, in a catalog that is not the install catalog (D-47). A missing checkbox fails W03 with `table not pickable: <t> state=person|app`; every failed row leaves `fail_<row>_<vp>_<theme>.txt|.html|.png`.
- Submit: `python3 submit_walk.py --profile P --app APP_URL --base /Workspace/Users/<you>/walks smoke.mjs smoke`
- Wait in the background: `./wait.sh P RUN_ID done.txt &`; results (`results.json`, `shots/`, `walk.log`) land in the printed workspace folder.
- Fetch: `databricks workspace export-dir <folder> <local> --profile P`.
- Rows in `results.json` carry consoleErrors, pageErrors, badResponses; a row is PASS only when all are empty.
- Never print the token; never commit hosts, tokens or workspace names.
- One-row walks (REQ-1085, `rowwalk.mjs`): `walk812`, `walkc65006`, `walkcaseplan400`, `walkvaluenodata`, `walkdocsexport404`, `walkstartsync`, `walkaud03`, `walk593a`, `walk634`. Each exports a spec; `expect()` returns failures, so a missing element is FAIL. Row args are listed at the top of each script (`--session`, `--uc`, `--unreadable`, `--genapp`...). Dry-run tests with fixture pages: `test/*.test.mjs` (also run by `frontend/test/liveWalkDryRun.test.mjs`).
- Document walks (`walk620.mjs`, `journey_docs.mjs`) on an older run: pass `--grant-folder <run's business folder> --app-sp <App service principal client id>`; docs/save writes with the App's own token and needs CAN MANAGE there (REQ-620). `fixture.mjs` holds the step; the walk stops red with the workspace answer if the grant is refused.

## Cleanup (C93-CLEANUP-COLLISION)
Delete a walk's Apps and jobs only through `owned_cleanup.py`: record each name when you create it (`--record NAME`), then pass the exact names to clean up. It prints a dry-run list first, refuses any name you did not record and any `inspire-live-walk-sales*` App, and deletes only with `--execute`. Never list and filter by prefix or glob.
