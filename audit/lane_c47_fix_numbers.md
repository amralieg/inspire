# lane/c47_fix_numbers (ledger C47-P0-03): no app change, every test but one asserts the pre-REQ-821/821b format

Decisions (app/docs/requirements/ledger.md:1279 REQ-821 "no decimals", whole numbers incl. percents; :1292 REQ-821b K/M/B keep one decimal, amounts under $1 read "<$1").
Commits: 2ce89a27f (REQ-821 no decimals, squash w36-nodecimals; percent(digits=0) format.js:157, changeParts toFixed(0) :326, counted/fullNumber/records decimal maxFractionDigits 0, valueWizard.js:158 figureText, c44NoDecimals.test.mjs asserts shell.percent(12.34)==='12%', figureText('number',3.14159)==='3'); ee884ee3a (REQ-821b compact one decimal format.js:68, targetKpi.js:134 compactNumber, underOne format.js:82 / targetKpi.js:123, runPlanClient promptCacheText).

| test | class | evidence | cause |
|---|---|---|---|
| shell format.test.mjs:58,65,98,160 | CONTRADICTION | REQ-821, 2ce89a27f format.js:157,326 | 0.1% -> "unchanged", 10.0% -> 10%, 4.0% -> 4% |
| shell format.test.mjs:124 | CONTRADICTION | REQ-821, 2ce89a27f format.js:292 fullNumber | 1,234,567.89 -> 1,234,568 (identifiers/counts unaffected, only the first assertion differs; soft-assert run showed no other mismatch) |
| shell sums.test.mjs:49 | CONTRADICTION | REQ-821, 2ce89a27f money.js amountText | 1,234.5 USD -> 1,235 USD (only mismatch at :61) |
| shell whole.test.mjs:49 | CONTRADICTION | REQ-821b ee884ee3a format.js:73; REQ-821 records.js:569 | 1.23M -> 1.2M (:56,:57); decimal 0.1235 -> 0 (:62) |
| shell viz.test.mjs:92, kindlayouts.test.mjs:240, kindlayouts_b.test.mjs:89, planmodes.test.mjs:253,329 | CONTRADICTION | REQ-821 percent whole, c44NoDecimals.test.mjs shell.percent(12.34)==='12%' | 55.3->55%, 12.0%->12%, 90.0%->90%, 10.0%->10%, 20.0%->20% |
| shell shell.test.mjs:32,55 | CONTRADICTION | REQ-821b ee884ee3a format.js:73, REQ-821 | $1.23M -> $1.2M, 4.2% -> 4% |
| backend c26Sw3ValueBound.test.js:45 | CONTRADICTION | REQ-821b ee884ee3a targetKpi.js:138 | $2.24T -> $2.2T |
| rc6b07ProvisionalSum.ui:45, valueCardBoxes.ui:70 (also :205,:224), c22Ui6.ui:73 | CONTRADICTION | REQ-821b ee884ee3a targetKpi.js:140 / moneyReview | $3.11M->$3.1M, $2.39M->$2.4M, 1.34M->1.3M |
| d16CacheView.ui:20,69 | CONTRADICTION | REQ-821b ee884ee3a runPlanClient.js:33 underOne | "$0.42 saved" -> "<$1 saved" |
| valueFormulaLine.ui:36,100 | CONTRADICTION | REQ-821 2ce89a27f valueWizard.js:158 | "1.8 hours saved" -> "2 hours saved" (8,352 times a year and $104 still match) |
| a12RunsEmptyPlan.ui:37 | FLAKY | passes 3 of 3 alone on 2d5c0d63b: runs 522313542905759, 686440549643507, 523409868369295 all TERMINATED SUCCESS | test reads the row text right after it appears, before the run check answers (race under shard load); not a number format |

Note for the owner: REQ-821 whole numbers also turns a decimal record field 0.1235 into "0" and a real 0.1% change into "unchanged"; kept as decided, flag if unintended.
