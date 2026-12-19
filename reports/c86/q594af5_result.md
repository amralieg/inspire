# q594af5 REQ-594a (value dialog: live formula on every step)
Finding: origin/dev 5f7fced53 already satisfies the row. The footer (457db8fa7) was replaced by the formula bar under the dialog title (REQ-773/782, bab3d9443 "formula bar on every value step"; 6d9f28c92 test T-594-a-04). FormulaBar takes plan, answers, yearly, status as props, so it re-renders as inputs change. FormulaFooter.jsx has no importer left (dead file, not touched: out of scope).
Unit proof: node --test app/frontend/test/ui/r594_valueDialog.ui.test.mjs on origin/dev: T-594-a-03 and T-594-a-04 pass.
REQ-594a PASS(code+test) scratch/c98_q594af5 5f7fced53 live walk on my-gcp pending
