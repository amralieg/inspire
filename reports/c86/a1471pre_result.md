# a1471pre result (REQ-1471)

Base: origin/dev b27a6ed3 plus merge of origin/scratch/c98_a1471node (report only, no code).

## Classes found (evidence read with Haiku scouts, my-aws and my-uae, read only)
| Class | Count | Root cause | Fix |
|---|---|---|---|
| (a) "no test files selected" | 11 reported; 2 read (my-aws 1005663339511410 files=`backend/test/req593*`, my-uae 147462873935277 files=`rowGroups,rc13DataFilters,implementWizardApp`) | `--files` globs were matched only against the repo path (`app/backend/...`) and the basename (`x.test.js`), so app-relative globs and bare names matched zero files; the run was created, then failed after about 55 s | one shared `select_paths` + `glob_matches` (path, path under app/, under suite folder, basename, name before first dot); `preflight` in `submit` refuses an empty selection or empty shard before any upload or run |
| (b) "SystemExit: 1" | 8 reported; 2 read (my-aws 124787540510539, 133256996425801) | NOT from serverless_ci_runner.py: run 124787540510539 is job "semunity-suite" (python_file `semunity_ci/suite_runner.py`, a workspace file outside this repo; failing test `test_undefined_names`), 133256996425801 is a "c44-int-walk" walk task. Neither name appears in this repo (grep: no hit). Only the CI runner is fixable here. | Runner: failure error now leads with `suite S shard i/n failed (rc=N): <first failing line>`; a stray SystemExit in the notebook is re-raised naming suite and shard. The out-of-repo suite_runner.py needs the same one-line change by its owner: NOT fixed here. |
| (c) TIMEDOUT with no text | 0 found | scan of the last 50 my-aws runs: 15 inspire-ci, 0 TIMEDOUT (1 TIMEDOUT of another job). Not reproduced, so no timeout value changed. | guard only: `build_payload` refuses a job timeout not above the per-test pytest timeout (`TEST_TIMEOUT`, 600 s); default 3000 s unchanged |
| (d) "REFUSED suite shell/frontend" | not counted | refusal came from the runner after the run was created | `preflight` applies `node_refusal` before submit; `main` prints `NOT SUBMITTED: ...` and returns 2 |

Other submit paths (grep `runs/submit`): app/inspire_lib.py (product implement job) and app/agent/tests/scripts/discover_ab_run.py (discovery run) are not CI submits and are unchanged; serverless_ci.py is the only CI submit in the repo.

## Files changed
app/scripts/serverless_ci_runner.py, app/scripts/serverless_ci.py, app/agent/tests/test_serverless_ci.py.

## Lines (added/removed)
src 77/15 (runner 61/12, submit 16/3), tests 69/0.

## Raw counts
- `pytest app/agent/tests/test_serverless_ci.py` after the fix: 30 passed (24 old, 6 new).
- Same file against origin/dev sources: 6 failed (the 6 new tests), 24 passed.
- `node --test backend/test/noCompanyNames.test.js`: pass 11 fail 0. `cmp` of both notebooks identical; `bundle-agent-notebook.mjs` leaves no diff.
- No serverless run submitted (CI hold). No App, job, alert, dashboard or Genie space created (D-33: none).

Existing assertions untouched. Two small existing behaviours changed on purpose: the `--files` match is wider, and the runner's "no test files selected" message now names suite, shard and files.

DONE 285c23b9037e38eedc56be18d687c0620e82df8a
