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
