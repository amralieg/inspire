C72-GENAPP-NODECISION (High, REQ-445)

Root cause (the generated App's One-by-One card, app_shell web + the focus designer prompt):
1. Focus.jsx fill() wrote the {value} slot as String(raw): raw floats ("drew 0.1576... members"), and an empty gap for missing data.
2. The decision buttons rendered only on the last step, and nothing rendered when the spec's choices were missing or none was an allowed action, so a card showed only Back/Next/Skip.
3. The value chip read the counter once per page, so a saved decision never moved "$0 so far".
4. The designer prompt never told the model to derive the choices from the use case or to keep numbers inside {value}.

Fix (every site; closing grep: no `String(value)` left in Focus.jsx, one fillAnswer, one choicesOf, one actRecords event):
- focus.js: fillAnswer (rounded number, "not available" for missing or placeholder), choicesOf + FALLBACK_CHOICES (record action set when the spec has none usable).
- Focus.jsx: uses both; the decision shows on every step.
- api.js actRecords dispatches inspire:record-acted after a saved decision; ValueCounter.jsx ValueChip re-reads the counter on it.
- inspire_lib.py implement_app_focus_prompt: two rules (choices from the use case's stated actions, labelled as clicks; numbers only via {value}); notebook cell and app/ copies regenerated, both notebooks cmp equal.

Files: app/agent/agent/app_shell/web/src/{focus.js,Focus.jsx,api.js,ValueCounter.jsx}, app/agent/agent/inspire_lib.py, dbx_inspire_ai_agent.ipynb (agent/ and app/), app/inspire_lib.py.
Lines added/removed: src 71/14, tests 37/0 (git diff, excluding the two notebook mirrors' copies of the same 5 lines).

Tests (extended existing files, no decided test edited):
- web/test/focus.test.mjs: "a card whose spec has no usable decision still offers the record actions", "a card keeps the decisions its spec states" (must keep), "the answer line rounds a raw float...", "the answer line says not available for a missing value..." fail before (choicesOf/fillAnswer absent; old String(value) gave "0.15761234567"), pass after (focus.test.mjs 7/7).
- tests/unit/req540_focus_designer_test.py: test_the_prompt_asks_for_click_decisions_and_people_numbers fails before, passes after (9 pass; test_the_page_json_the_app_bundle_writes_holds_the_focus_spec fails identically before and after: sqlglot missing on this host).
- noCompanyNames.test.js 9/9; bundle script leaves no diff; both notebooks cmp equal.

NOT done: app_shell.b64 (the embedded shell) not regenerated, it needs the web build (npm) and the installer walk; focusJourney.test.mjs and d506_value_chip.test.mjs need playwright (not on this host), left for serverless CI; no live walk, so no PASS on REQ-445.goal yet. The value counter only moves where the page has a value rule; a page with none still shows no amount.
DONE 75716e6a0

---
Follow-up fixgen2 (Opus review of 75716e6a0), C72-GENAPP-NODECISION REQ-445
1 High: app_shell.b64 regenerated (embed write from app/agent, plus the generated notebooks the check named); embed check passes ("app_shell.b64 and the notebook pins match the repo", "generated notebooks current"); bundle script re-run, both agent notebooks cmp equal.
2 Medium: api.js undoRecords wraps the call with acted(), so records/undo fires inspire:record-acted and the chip moves back.
3 Medium: behaviour tests added: focusJourney (c0) Mark done / Not an issue / Snooze / Assign visible on s1, s2, s3; d506_value_chip re-reads after a saved act and after an undo ($0 so far -> +$1,000 -> $0 so far, through the real api.js). Both are playwright tests, not runnable on this host (no browser): left for serverless CI, syntax-checked only.
4 Low: plainNumber: whole numbers under 10000 print as is (2024, not "2K"); fractions under 1 keep 2 significant digits (0.0004, not 0). focus.test.mjs covers both.
5 Low DRY: fillAnswer uses format.js NOT_RECORDED ("Not recorded"); NOT_AVAILABLE removed; ACTION_LABELS in focus.js feeds FALLBACK_CHOICES and AgentParts (OFFER_BUTTONS removed); designer prompt and its test say "Not recorded".
6 Very Low: stale comments fixed (Focus.jsx:2 "a decision on every step"; focus.js stepsOf note).
Lines (src +15/-16, tests +63/-4; generated b64 and notebooks excluded).
Tests run locally: focus.test.mjs 13/13; noCompanyNames 9/9. Before/after: focus.test.mjs fails on the old source (import of ACTION_LABELS missing; old plainNumber gives "2K" and "0"), passes now. The python designer test could not run here (pytest missing); only its prompt wording changed.
NOT done: no live walk, so no PASS on the playwright rows; npm run build in app/frontend not run (the change is in the app_shell web, built by the embed write).
