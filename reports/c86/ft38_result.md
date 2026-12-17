# ft38 result (branch scratch/c98_ft38, base origin/dev e098fb28f)
No code change: every row is already on dev with a test that runs the code path. Tests run locally (Playwright UI, 2 batches of at most 3 files); the full CI run and live walk belong to the coordinator and the walk builder. Ledger status text for these rows still says BUILDING and was not edited.

REQ-512 ON-DEV e098fb28f: per-row Build MVP / Generate docs / value box (empty value is the Calculate value action), sortable header buttons, bulk actions on multi-select. Tests: c43ReviewRowLayout (9b48246e1), req512SortHeaders and req512BulkActions (04e601854). Run 1: 14 tests, 14 pass, 0 fail. Width rule superseded by decided REQ-520 (caps).
REQ-512b ON-DEV e098fb28f: buttons beside the name, pencil rename on the row, run total value in the header run box, score and value boxes. Tests: c43ReviewRowLayout (layout), inlineRename 4/4 pass (pencil, Enter/Esc, Saving state, empty refused; 16e0d165e), c47ReviewLayout (run total value; 55e7791a5). Run 2: 8 tests, 8 pass, 0 fail.
REQ-512c ON-DEV e098fb28f: bigger name (>=18px), value and score boxes right of the name and never over the text, at 1440, 1280 and 390. Test: c47ReviewLayout 4/4 pass (run 2); c43ReviewRowLayout also pass (run 1).
REQ-512d ON-DEV e098fb28f: no Build next on Review, run box shows run name and run total value. Test: c47ReviewLayout asserts zero [data-build-next], no "Build next" text, h2 run name, one [data-run-total-value] at 3 widths; pass (run 2).
REQ-512e ON-DEV e098fb28f: no Domain or MVP column, Build MVP and Generate docs share the column, domain is a line in the name card. Test: c43ReviewRowLayout (asserts no 'domain' sort head); pass (run 1).

Assets created: none (no App, job, alert, dashboard or Genie space). Destructive steps skipped: none.
Not covered: live-walk proof (a later walk builder); REQ-512f is not in this task.
Setup note: GitHub refused the clone (rate limit), so the clone was seeded by copying a sibling clone and branching from its origin/dev (e098fb28f); fetch of newer dev failed (pack error), so dev could be a few commits ahead.
DONE 742b1f818
