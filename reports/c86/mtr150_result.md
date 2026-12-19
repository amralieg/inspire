# mtr150 merge train (REQ-230, REQ-314, REQ-1479, REQ-1473)
scratch/c98_fx230r4 MERGED 753d18ad5 (fix e6aa5caec, result DONE e6aa5caec)
scratch/c98_hb04r4 MERGED 7971824b9 (fix b484f16bb, result DONE f880c6d83)
scratch/c98_cr1479d MERGED 0171416c4 (fix d5a37b422, result DONE d5a37b422)
scratch/c98_g1473v MERGED 55ac1dafb (fix 597075d39, result DONE 597075d39); conflicts in the generated lib asset-table line and 6 notebook copies resolved by keeping dev's and regenerating (gen_notebooks.py write, embed.py write, bundle-agent-notebook.mjs); no test touched
test app/agent/tests/unit/fixready6_formula_columns_decimal_test.py + v130_genie_value_test.py: 147 pass, 0 fail (pytest, one run)
test app/scripts/live_walk/test/test_owned_cleanup.py: 11 pass, 0 fail
test app/backend/test/accessSweep.test.js: 20 pass, 0 fail
test app/frontend/test/ui/permissionDialogCopy.ui.test.mjs: 6 pass, 0 fail
notebooks: both dbx_inspire_ai_agent.ipynb copies cmp-identical, 5,859,798 bytes each (under 6,000,000), all four notebooks ast.parse cell by cell; bundle leaves no diff; embed check and gen_notebooks check current
leak: node --test backend/test/noCompanyNames.test.js 11 pass 0 fail; added-line scan vs origin/dev for local paths or emails finds hits only in inherited result files reports/c86/fx230*_result.md, hb04r2_result.md (inherited from the source branches, not edited here; the one test-file hit did not reproduce on inspection)
node suites proved locally only (serverless node CI is on hold, D-G13-14); GitHub CI run for the pushed branch is not cited here
Created no App, job, alert, dashboard or Genie space (D-33: nothing to delete)

DONE 55ac1dafb
