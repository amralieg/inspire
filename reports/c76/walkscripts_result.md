# C76 walk scripts (REQ-1085)

Nine one-row walks under `app/scripts/live_walk`, on a shared runner `rowwalk.mjs` (both screens 1440x900 and 1280x800, a screenshot `shots/<id>_<viewport>.png`, console, page and 4xx/5xx capture through `walklib.mjs`, submit with `submit_walk.py`). A row is PASS only when `expect()` returns no failure and no error was captured, so a missing expected element is FAIL. Dry-run tests with fixture pages (one good page that must pass, several broken pages that must each fail) are in `app/scripts/live_walk/test/`; `app/frontend/test/liveWalkDryRun.test.mjs` runs them in the frontend unit suite. Local result: 66 pass, 0 fail.

| Row | Script | Args | Test (must-fail cases) |
|---|---|---|---|
| REQ-812 | walk812.mjs | --session | walk812.test.mjs (no map, 2 curves, solid curves, missing tier name, equal bubbles, unlabelled bubble) |
| REQ-C65-006 | walkc65006.mjs | [--failedrun] | walkc65006.test.mjs ("2 MVPs built", no failed chip, no header mark, non-square mark, misaligned column) |
| C70-CASEPLAN-400 | walkcaseplan400.mjs | --session --uc | walkcaseplan400.test.mjs (400 answer, error alert, dialog gone, no request) |
| C72-VALUE-NODATA | walkvaluenodata.mjs | --session --uc | walkvaluenodata.test.mjs (no notice, other text, error alert, no dialog) |
| C66-DOCS-EXPORT404 | walkdocsexport404.mjs | --session | walkdocsexport404.test.mjs (404, nothing listed, no 200) |
| C67-START-SYNC-ROUTES | walkstartsync.mjs | none | walkstartsync.test.mjs (504, over 55 s, wizard closed, alert) |
| REQ-AUD-03 | walkaud03.mjs | --session --unreadable | walkaud03.test.mjs (table not named, no button or reason, empty page) |
| REQ-593a | walk593a.mjs | --session --readable --unreadable | walk593a.test.mjs (readable missing, unreadable not named, no button, rows leaked) |
| REQ-634 | walk634.mjs | --genapp | walk634.test.mjs (empty, error text, NaN, no data, sideways scroll, nothing to click) |

## What is NOT proven
- None of the nine ran against an installed App: selectors come from the frontend source and existing UI tests, the proof here is the fixture tests. First live run may need label tweaks (the Value dialog steps in caseplan400 and valuenodata, the Documents buttons in docsexport404).
- REQ-593a needs a second identity token as WALK_TOKEN; the "no read through the service principal" half is checked only as no rows of the unreadable table on the page.
- REQ-634 checks the generated App page only; the dashboard and Genie space (T-DASH-01) are not scripted yet.
- C67-START-SYNC-ROUTES opens the wizard and watches POST timings; driving each route to completion stays in journey.mjs.

## Finding for the coordinator
REQ-812 in the ledger names the tiers Leaders, Major Players, Contenders, Participants; the shipped map (`shared/useCaseTier.mjs`) uses Investigate, Explore, Plan, Invest. walk812 checks the shipped names. If the ledger names are the ask, the row is not met.
