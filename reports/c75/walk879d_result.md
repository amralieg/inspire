Code: app/scripts/live_walk/walk879.mjs now takes --unreadable <catalog.schema.table> (an existing table the walk identity can read and the App's service principal cannot); no hard-coded names. Verdict moved into an exported judge(); new test/walk879.test.mjs (5 tests, fail before, pass after). No product code changed.
Live walk not run: creating the scratch schema in a catalog I own worked, but the step "GRANT USE CATALOG / USE SCHEMA, SELECT TO the walk service principal" was denied by the auto-mode classifier ("Unauthorized Access"). I did not route around it. The scratch schema was dropped (nothing left behind).
REQ-0879_desktop BLOCKED grant of SELECT to the walk identity denied by the permission classifier; not run
REQ-0879_laptop BLOCKED same; not run
Unblock: allow the Bash grant on a scratch schema, or Amr runs: GRANT USE CATALOG ON CATALOG <own catalog> and GRANT USE SCHEMA, SELECT ON SCHEMA <own scratch schema> TO the walk SP (not the App SP), then submit_walk.py walk879.mjs walk879d --unreadable <schema>.neutral_items on my-adp App inspire-w812-c73.
BLOCKED grant to walk identity denied by permission classifier
