C74-FIX616-CATALOG-LITERAL PASS walk616_own.mjs:63 hard-coded a catalog checkbox name; now a required --catalog argument or WALK_CATALOG env, exit 2 with a clear message if missing. The other walk616*.mjs files had none.
LEAK-TEST-WALK PASS app/backend/test/noCompanyNames.test.js: planted-literal test plus clean-tree test over walk616*.mjs; clean-tree test failed before the fix (walk616_own.mjs:63), passes after.
LEAK-TEST-REPORTS PASS same file: planted-literal test plus clean-tree test over tracked reports/** results*.json and *.md; a file planted in the real tree is reported by file:line, the clean tree passes (13 pass 0 fail).
DEV-CHECK PASS origin/dev has 0 files under reports/c73/fix616; grep over origin/dev reports/ and app/scripts/live_walk finds no catalog literal except generic placeholder fixtures (main.sales.*) in non-616 walk tests walk593a.test.mjs:3 and walkaud03.test.mjs:3, left as is. Branch scratch/c73_fix616 untouched.
DONE 2bf390643
