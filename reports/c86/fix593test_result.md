R-593a PASS fail-first unit test in app/frontend/test/ui/r593DataGrid.ui.test.mjs (RC6-AUD-02 test, long-owner row, 1280x800); test commit 64e7b1be1f; no App, no install, no walk
FAILS on 5c8261d21^ (CatalogGrid.jsx swapped in, this file only; ℹ pass 13 / fail 1): AssertionError: ask line wraps, white-space nowrap / expected: /normal|pre-wrap|break-spaces/ / operator: 'match' / diff: 'simple' / }
PASSES on branch (ℹ pass 14 / fail 0; tail: ℹ fail 0, cancelled 0, skipped 0, todo 0, duration_ms 27195)
Command: from app/frontend: node --test --test-global-setup=test/ui/prebundle.mjs test/ui/r593DataGrid.ui.test.mjs
Note: node_modules copied from a sibling clone (same package-lock.json; npm registry unreachable). Created no Apps/jobs/alerts/dashboards/Genie spaces.
DONE 1a2a05e724
