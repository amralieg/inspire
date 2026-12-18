# q512 result (REQ-512)

Step 1: origin/dev 92c9a45ed already carries REQ-512 (row actions, sortable headers, bulk bar, wide frame later narrowed by REQ-520).
Evidence: db2b1d877 (sortable headers + aria-sort), a6d6e1cbf (reverse sort), 0b064bc60 (docs flag), 55e7791a5 (row layout test); tests frontend/test/ui/req512BulkActions, req512SortHeaders, req512FullWidth, req512WideAllPages, req520_wideLayout.
No code change needed. Live proof: build in progress (dry-run release v9.5.1-rc.5 from 92c9a45ed, profile my-aws).

WAITING build v9.5.1-rc.5 my-aws then run drive_install.py and walk
