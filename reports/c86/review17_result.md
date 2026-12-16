# review17: Opus re-review of fix/c94_fixreview500 code commit 3d2e7e58a (C89-MISSINGTABLE-500 follow-up, C94-REVIEW-CONSOLE-ERRS)

Verdict: APPROVED. Not merged.

Scope: git diff origin/dev...3d2e7e58a -- . ':!reports' (3 branch commits: faef82ba2, 39f8502eb docs, 3d2e7e58a). Source: 9 files, tests: 7 files, frontend dist rebuilt for the ResultsPage optional=1 probe.

## (1) Regex cannot match a column, permission or syntax error
Planted 21 messages through isMissingTableError / isMissingObjectError (app/backend/lib/inspireFeedback.js:14-26):
- Match as missing (correct): TABLE_OR_VIEW_NOT_FOUND, SCHEMA_NOT_FOUND, DELTA_TABLE_NOT_FOUND "doesn't exist", "Table not found:", "table or view not found:"; CATALOG_NOT_FOUND and NO_SUCH_CATALOG_EXCEPTION only via isMissingObjectError.
- No match (correct): bare "not found", "Column not found", "Column `x` not found in table `t`", UNRESOLVED_COLUMN.WITH_SUGGESTION, DELTA_COLUMN_NOT_FOUND, COLUMN_NOT_FOUND "cannot be found", FIELD_NOT_FOUND, INSUFFICIENT_PERMISSIONS "does not have SELECT on Table", PERMISSION_DENIED "USE SCHEMA on Schema", PARSE_SYNTAX_ERROR "near 'table'".
- R1 claim holds: "not found" alone no longer matches; the anchor at inspireFeedback.js:20 needs table|view|schema directly before it.
- Low, not blocking: the unbounded `.*?` at inspireFeedback.js:19 still matches a text that names a table before a column phrase, for example "In table `t`, column `x` does not exist". That part ("does not exist") is already on origin/dev, and Databricks column errors use UNRESOLVED_COLUMN / "cannot be resolved", which do not match. A later hardening could bound it, e.g. `\b(?:table|view|schema|relation)\b[^,;:]*?`.

Closing grep (git grep at 3d2e7e58a, app/backend + app/shared + app/frontend/src, no tests, no dist) for TABLE_OR_VIEW_NOT_FOUND|SCHEMA_NOT_FOUND|DELTA_TABLE_NOT_FOUND|CATALOG_NOT_FOUND|was not found, plus every regex .test on does not exist|not found|NOT_FOUND|cannot be found:
- inspireFeedback.js:18,19,20,25 (the one detector)
- inspireImplement.js:2380 (synthetic message text, not a detector)
- inspireImplement.js:2919 `isMissingObjectError(text) || /was not found/i` (bare "was not found" kept from dev; gated by the table's catalog name being in the text, tableAccessReason:2916)
- macroRoutes.js:11 NO_ACCESS (see 3)
- not missing-table detectors: sqlInputs.js:46 (event_id column), server.js:805/3472 (column), server.js:1132 (publish RESOURCE_DOES_NOT_EXIST), genieCodeCheck.js:54 (model endpoint), server.js:4482-4531 (user messages)
No other hand-rolled missing-table regex remains.

## (2) New tests fail on origin/dev and pass on the branch
Files (3): valueTotalsAccepted, c36Candidates, inspireImplement.
- Branch: 140/140 pass.
- origin/dev source (backend/lib + server.js from origin/dev, branch tests): 136/140, the 4 new must-fail tests fail: "no value ledger (Table or view not found:)", "no value ledger ([DELTA_TABLE_NOT_FOUND])", "a DELTA_TABLE_NOT_FOUND candidate read answers an empty list", "a DELTA_TABLE_NOT_FOUND probe counts as a lost table".
- The 2 negative tests ("a column error on the ledger stays a 5xx") pass on dev (dev never matched them) and fail on faef82ba2 (valueTotalsAccepted on faef82ba2 source: 6/8, exactly those 2 fail), so they guard the R1 regression.
- Not run here (3-file cap): c46MatchAccepted, c33WizB, d6RunPlans, workspaceFolders.

## (3) macroRoutes NO_ACCESS
Right to leave it: macroRoutes.js:78 already throws only when the error is neither NO_ACCESS nor isMissingTableError, and both give the same "blocked: request access to the listing" answer for a marketplace share; NO_ACCESS is an access classifier, and its TABLE_OR_VIEW_NOT_FOUND alternative (macroRoutes.js:11) is redundant with the :78 detector but harmless.

## (4) Scratch merge into origin/dev, reports removed
Scratch branch: origin/dev + --no-ff merge of 3d2e7e58a, reports/ dropped, no conflicts (64 paths).
- app/scripts/premerge-check.sh: 13/13 pass (the first run was 12/13 only because the untracked reports/ folder from the merge sat at the repo root; moved aside, re-run 13/13).
- Notebook cmp: agent/agent vs app for dbx_inspire_ai_agent.ipynb, inspire_discover.ipynb, inspire_generate.ipynb, inspire_lib.py all OK (the branch commits touch no notebook) after bundle-agent-notebook.mjs; git status clean.
- Bundle diff: `vite build` in app/frontend left git status empty (tracked dist reproduces exactly). The backend bundle (app/backend/build/server.js) is untracked and could not be built here (esbuild not installed), so it has no tracked diff to compare.
- Scratch branch deleted locally, never pushed.

## Not done
No merge, no live walk, no serverless run (not asked). Frontend deps came from a sibling clone's node_modules (same package-lock.json) because the public npm registry is blocked here.

DONE a3254b9de
