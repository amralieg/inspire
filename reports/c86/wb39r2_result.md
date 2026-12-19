# wb39 result (REQ-534 REQ-535 REQ-536 REQ-537 REQ-538 REQ-539)

Build: origin/dev d3e8b1a94, dry-run release v1.6.2-rc.9-dry (assets via internal proxy), scratch App inspire-c98-wb39 on my-aws, catalog amr_ali_cat, workspace folder c98wb39.
Installer run 789979135029211 submitted 08:30Z. Settings file ~/rcset_wb39.json (outside git: copy of rcset_wb19.json with wb19 -> wb39), work folder ~/c98w/wb39/work.
Builder results already say REQ-534/535/537/539 need a generated use-case App (not the installer App); REQ-538 needs a finished results catalog. Next session: confirm install, find or build a results fixture, walk the rows.


Continuation wb39r1 (origin/dev d3e8b1a94, installed build v1.6.2-rc.9 dry-run, App inspire-c98-wb39 on my-aws, run 789979135029211 SUCCESS).
Fixture: the App's own results schema already holds finished runs; granted the App service principal USE/SELECT on it and on the card_games source schema. Walk script app/scripts/live_walk/walk538.mjs (1440x900 and 1280x800).
REQ-538 FAIL d3e8b1a94 walk run 1027650442031025 shots REQ-538_desktop.png REQ-538_laptop.png: wizard numbers match SQL on results_json of session 1797629637307520967 (counter 36 = 36 SQL; after goal "Enable Data-Driven Decisions" 34 = 34 SQL; banner "Picked for you: 34 of 36"; Start over resets to 36 with nothing pressed; Show all restores), 0 console errors, 0 4xx/5xx at both viewports. FAIL: the list holds only 20 [data-use-case-row] elements before the wizard, after Done (expected 34) and after Show all (expected 36), even after scrolling to the end. Suspect the full/light row chunking in app/frontend/src/pages/ResultsPage.jsx listRows (line 1433, rowLimit ROW_CHUNK=20 at 1418) or the walk locator; not yet separated, first diagnostic: dump the DOM of the list region after 5 s.
REQ-534 NOT-RUN needs a generated use-case App (chips in records/story views): MVP build walk run 131058963049434 submitted, see WAITING line.
REQ-535 NOT-RUN same (Ask Genie lives in the generated App).
REQ-536 NOT-RUN same (agent text and tiers in the generated App).
REQ-537 NOT-RUN same (One by one wizard needs an agent-written focus_spec).
REQ-539 NOT-RUN same (focus spec feeds the generated App; validator has no UI of its own).
Created and left in place for the continuation: App inspire-c98-wb39 (D-33 deletion pending after the walks), workspace folders under /Workspace/Users/<me>/walks (wb39r1_*, wb39r1b_*, wb39r1mvp_*). Grants on scratch catalog schemas are kept.


wb39r2 (origin/dev d3e8b1a94, App inspire-c98-wb39 on my-aws): MVP build walk run 131058963049434 had only waited 60 s; its MVP cell read "?" (B04 to B06 FAIL on timing), the MVP build job 79484786431717 (run 384074025918262, Prioritize Sets for Reprint Decisions) was still RUNNING at 09:12Z, so no generated App exists yet. REQ-538 diagnostic walk walk538diag.mjs (DOM counts of [data-use-case-row], light rows, keys) submitted as run 729541762626553, results folder walks/wb39r2diag_20261219T091231Z.
REQ-534 NOT-RUN waiting on generated App
REQ-535 NOT-RUN waiting on generated App
REQ-536 NOT-RUN waiting on generated App
REQ-537 NOT-RUN waiting on generated App
REQ-539 NOT-RUN waiting on generated App
WAITING 729541762626553 my-aws read results.json DIAG line in walks/wb39r2diag_20261219T091231Z to find why only 20 rows are in the DOM; then check MVP run 384074025918262 (job 79484786431717): when SUCCESS find the generated App (databricks apps list, name from the use case AI046UC001), walk REQ-534/535/536/537/539 with rowwalk scripts at 1440x900 and 1280x800, then delete App inspire-c98-wb39, the generated App, the MVP job and walk folders (D-33)
