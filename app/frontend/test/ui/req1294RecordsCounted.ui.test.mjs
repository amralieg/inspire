// REQ-1294 (Medium, ISS-C86-02): the Data step "Records counted" read 0 while the case plan was not loaded.
// Row-named proof: the real FormulaBar cases of c33Wz2FormulaBar.ui.test.mjs. Must-fail: a total of 0 or 12,000 where 9,000 is the sum of the
// counted groups (failed on the build before the fix); must-keep: the count shows "Not set" while unknown and "records a year" after the plan.
import './c33Wz2FormulaBar.ui.test.mjs';
