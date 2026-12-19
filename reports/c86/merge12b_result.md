# merge12b (REQ-1454, REQ-1462)
Base origin/dev e32c4d162; merged origin/scratch/c98_merge12 (tip f94f8ea02, no-ff). reports/ stripped from the merge commit.

## Conflicts
| path | resolution |
|---|---|
| app/frontend/dist/** (rename/rename, add/delete) | dev side, rebuilt with npm ci + npm run build |
| app/agent/agent/inspire_discover.ipynb, inspire_generate.ipynb, app/inspire_discover.ipynb, app/inspire_generate.ipynb | dev side, then regenerated (embed write, gen_notebooks write, bundle-agent-notebook) |
| app/scripts/live_walk/rowwalk.mjs | both kept: dev applyExpected (used by runSpec, covered by walk879.test.mjs) and branch applyExpectedBad (exported, covered by rowwalkExpectedBad.test.js); runner uses dev's. Dropped: branch's runner hunk (equivalent behaviour) |
| app/scripts/live_walk/test/test_submit_walk.py | both tests kept (test_app_must_be_a_url, test_walk_task_copies_every_data_file_a_walker_reads); no assertion edited |

## Checks
- embed check --build: "app_shell.b64 and the notebook pins match the repo"; gen_notebooks: "generated notebooks current"
- bundle-agent-notebook leaves empty diff; both notebook copies cmp-identical, 5,872,672 B (< 6,000,000)
- test_submit_walk.py: 6 tests OK (unittest; pytest not installed)
- node --test noCompanyNames + walkpick + rowwalkExpectedBad: 12 tests, 12 pass, 0 fail
- Not run locally: full CI (coordinator, serverless). No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No live walk.

DONE eaa77e25a5eeefc30d51b260a7fc0e199a51d9f2
