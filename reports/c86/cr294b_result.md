REQ-294 NOT-ON-DEV: no REQ-294 commit on origin/dev; resolver not in repo (see cr294), so a repo-side merge guard was added (D-C100-5).
APP c98416b3aed16c97a603d1a8c5a373fc0ed53b01 agent: app/scripts/merge_notebook_guard.py + premerge-check.sh wiring + app/agent/tests/test_req294_merge_guard.py (4 passed in venv pytest; dropping merge FAILS, clean merge PASSES, allow-file, non-merge). Guard run on latest origin/dev merge commit: pass.
Checks: noCompanyNames 11 pass; both notebook copies cmp-identical; bundle script leaves no diff; premerge-check.sh exit 0. Notebook/UI unchanged, so no regenerate/build. Closing grep: only the two notebook paths are guarded (the two copies).
Live walk: NOT-WALKED (no App or UI change). No Apps/jobs created.
DONE 23d89a0c66606d8b967d10dde311ccef7aa4c8ca
