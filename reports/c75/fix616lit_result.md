C74-FIX616-CATALOG-LITERAL PASS one literal found: app/scripts/live_walk/walk616_own.mjs:63 hard-coded a catalog checkbox name; now required --catalog / WALK_CATALOG, exits 2 with a clear message if missing. Other walk616*.mjs files had none (grep over vibe_, amrali, _cat, airline, three-part names, adb-).
LEAK-TEST PASS app/backend/test/noCompanyNames.test.js: new planted-literal test + clean-tree test; before the fix the clean-tree test fails on walk616_own.mjs:63, after: 11 pass 0 fail. Closing grep over walk616*.mjs empty.
DONE 7d094485b
