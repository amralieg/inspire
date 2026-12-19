# wb39r3 result (continues wb39r2) (REQ-534 REQ-535 REQ-536 REQ-537 REQ-538 REQ-539)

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

wb39r3 (origin/dev d3e8b1a94, build v1.6.2-rc.9, App inspire-c98-wb39 on my-aws):
REQ-538 diagnosis: the 20 rows are the REQ-AUD-01 value shortlist ("The 20 most valuable of 36 use cases" bar with a "Show all 36" button, ResultsPage.jsx lines 848-868 and 2362-2368), not the ROW_CHUNK light-row chunking (diag run 729541762626553: 20 full rows, 0 light rows, shortlist text on the page). Product is correct; the walk locator counted the shortlist. walk538.mjs now presses "Show all N" before counting.
REQ-538 PASS d3e8b1a94 walk run 505686169160165 shots REQ-538_desktop.png REQ-538_laptop.png (folder walks/wb39r3b_20261219T104351Z): rows before 36 = SQL 36; wizard counter 36 then 34 = SQL 34; Done lists 34 rows with banner "Picked for you: 34 of 36"; Start over resets counter to 36 with 0 pressed; Show all lists 36; 0 console errors, 0 4xx/5xx at 1440x900 and 1280x800.
Generated App for the MVP build (run 384074025918262 SUCCESS): inspire-live-walk-card-2 (status ready, from __inspire_implement for AI046UC001), RUNNING on my-aws. Probe run 387050943570961 submitted to learn its pages.
Generated-App walk run 622611862411807 on inspire-live-walk-card-2 (use case AI046UC001, 234 open records), folder walks/wb39r3gen_20261219T105445Z, script app/scripts/live_walk/walkwb39gen.mjs, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx at both:
REQ-534 PASS d3e8b1a94 run 622611862411807 shots REQ-534_1440.png REQ-534_1280.png: One by one clicked, 1 [data-term-chip] in the step, click opens the Explainer dialog with an SVG graphic, Esc closes it.
REQ-537 PASS d3e8b1a94 run 622611862411807 shots REQ-537_1440.png REQ-537_1280.png: clicked One by one, wizard shows "Item 1 of 234" (234 = the Open tab count), 3 step dots (max 5), question, visual and Next, then All records leaves the wizard.
REQ-535 FAIL(walk check) d3e8b1a94 run 622611862411807 shots REQ-535_1440.png REQ-535_1280.png: product evidence good (input column 729 px at 1440 and 1280, asked a suggested question, [data-guided] answer with the 5 steps Look, What you see, What it means, Do this, Then check); the only failed check is "Send on the input line": the walk looked up the button by exact text "Send" and found none (sendY undefined). First file to look at: walkwb39gen.mjs, REQ-535 block, Send locator (aria-label of the Send button in app_shell/web/src/AskGenie.jsx). Not proven PASS.
REQ-536 FAIL(walk check) d3e8b1a94 run 622611862411807: the answer tiers exist (API tier values "Act now" 1 and "Review" 5, tabs Open 234, Send 0, Skip 0, Could not be checked 50, Mine 0, All 310) but the walk saw no "headline" JSON field in the responses it captured and its sum rule (Open+Send+Skip+Unchecked = All) is my wrong assumption (284 vs 310). Headline word cap (12) NOT proven live; python tests of yreq536 (serverless run 673771462831062) remain the proof. First file: walkwb39gen.mjs REQ-536 block.
REQ-539 FAIL(walk check) d3e8b1a94 run 622611862411807: the wizard rendered from one step id s1, but the walk's response listener caught no API body containing focus_spec (listener set after page load). Schema validator has no UI of its own. First file: walkwb39gen.mjs REQ-539 block (register page.on('response') before goto, or read the page API).
D-33 cleanup: deleted App inspire-c98-wb39, App inspire-live-walk-card-2, MVP job 79484786431717, workspace walk folders wb39r3*, wb39r2*, wb39r1*, wb39* (own). Not deleted: schemas and grants on scratch catalog (kept, listed), any Genie space the MVP build created (not checked).
DONE 2c8325c48
