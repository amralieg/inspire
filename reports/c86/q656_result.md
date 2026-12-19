REQ-656 NOT-WALKABLE scratch/c98_q656 9510676c2 Already satisfied on origin/dev: fix commits 553101402, 4ae94ac39, 1d6eb36f9 (17 default Excel columns + 2 strategy levels + filter <= 20; no raw-key dump). No code change needed; the ledger row is still OPEN, so the coordinator can mark it done.
Evidence: node --test test/req610Overview.test.mjs test/c40wr_wrdocs.xlsx.test.mjs on dev tip 9510676c2: 7 pass, 0 fail (they build and parse a real workbook and count header columns). test/ui/c24ExcelGroups.ui.test.mjs:184 also asserts 15-20 columns (not run locally).
Live walk NOT done: no scratch App was installed. The acceptance is a column count of a downloaded workbook, which those tests parse directly. If the coordinator wants a live download check, it needs a separate install on my-aws.
Created assets: none (nothing to delete under D-33).
DONE 9510676c2
