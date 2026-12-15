# fixrecords1 result (branch fix/c88_fixrecords1, from fix/c86_fixrecords0 cc706ed82; dev c048bab06)

Lines added/removed: src 0/0, tests 0/0. No code change: all three reds are flakes, not regressions of the branch. Branch src diff vs dev touches only the value wizard (CalculateValueDialog, FormulaBar, Steps, valueModel, valueWizard) and no docgen, StartWizard or Monitor code.

- 🟡 frontend_60of64 P6 (T-593-P6-01) "Run all 1 selected": FLAKE. Isolated runs of the test (`--test-name-pattern P6`, 4 each): branch pass 1 of 4, dev c048bab06 pass 1 of 4 (3 of 4 red on dev, same assertion "Run all 0 selected"). Whole-file runs: branch red 3 of 3, dev green 1 of 1, so the branch looked worse in whole-file mode, but the isolated rate is the same. Reverting any one of valueWizard.js / valueModel.js flipped single runs green, which fits a timing race (the run plan seeds after the Review step shows), not a code link: none of those files is imported by the start wizard. Not fixed: the race is in unchanged code, and the test may not change. Suggest a separate Medium issue.
- 🟡 frontend_55of64 Monitor "stays green when the bar is met": FLAKE. Isolated runs (4 each): branch pass 1 of 4, dev pass 3 of 4 (1 of 4 red on dev, same "Counting use cases..." text). Passed on the branch in the 2-file run. The Monitor is untouched by the branch.
- 🟡 funit_1of6 c28Crisp a1 (PDF >= 200 DPI, < 4,000,000 bytes): FLAKE (CI timeout, not an assertion). CI log: "test timed out after 120000ms"; the sibling PDF test RC7C-C-01 in the same shard took 116 s. Locally a1 passes in 25 s on the branch and 22 s on dev; the branch changes 0 lines under src/lib/docgen or shared. The DPI and byte bars were never evaluated. Bars unchanged.

Checks: noCompanyNames 9 pass; the two agent notebooks are identical (cmp); bundle-agent-notebook.mjs leaves no diff; no UI change, so no frontend build.
DONE 808edd258
