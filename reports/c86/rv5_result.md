# rv5 REQ-1461 ledger reconciliation (origin/dev 846a57c69; no walks; no code changed)
REQ-116 ON-DEV 7555883c3 app/agent/tests/unit/rc14_money_reporting_currency_test.py 21/21
REQ-118 ON-DEV 6bccea573 app/agent/tests/unit/rc14_key_measure_test.py 3/3
REQ-119 ON-DEV c806de3af f3c5926f5 app/backend/test/rc13DataFilters.test.js 6/6 (+ rc13_data_filters_test.py 37/37)
REQ-120 ON-DEV 89e37268f e91cbacd0 6bccea573 app/agent/tests/unit/rc14_genie_round_timing_test.py 3/3
REQ-121 ON-DEV 758e2126c c43cd6835 f3c5926f5 app/agent/tests/unit/rc13_strategy_pdf_test.py 2/2
REQ-122 ON-DEV f3c5926f5 (rc.8 tree+grid; later reshaped into the search-led column list by REQ-383/384, so no tree remains by design) frontend/test/ui/dataFilterColumnsOnly.ui.test.mjs 2/2 + dataFilterColumnRows.ui.test.mjs 8/8
REQ-123 ON-DEV 6bccea573 33776e3d3 app/backend/test/req123CopySchema.test.js 2/2
REQ-124 ON-DEV f3c5926f5 2022f3e42 app/backend/test/implementScopeBuild.test.js 9/9
REQ-125 ON-DEV 15352cfd3 (Open to List Tables removed, Row Groups added; the resizable split was later removed on purpose, REQ-588) app/backend/test/rowGroups.test.js 7/7 + frontend/test/ui/c24PaneSplit.ui.test.mjs 3/3
REQ-126 ON-DEV 15352cfd3 e80ada8d6 app/frontend/test/runStepBar.test.mjs 6/6 (run from app/frontend)
REQ-128 ON-DEV 1a6a6e12f 2bd47993e app/backend/test/metricViews.test.js 4/4 (+ implementMetricViews.test.js 7/7, rc13_metric_view_test.py 6/6)
REQ-129 ON-DEV 1a6a6e12f 207090a9a 1ab143c54 app/agent/tests/unit/rc13_data_filters_test.py 37/37
REQ-130 NOT-CODE a release goal (rc.10 installed fresh and walked E2E by the coordinator, ready by 03:30 UTC); its parts are REQ-127/128/129/023/098; needs a live walk, which this task excludes; no commit names it
REQ-131 ON-DEV af09ea8db 5f3837216 9fd6b29a5 1103893cc app/backend/test/accessSentences.test.js 4/4 (+ ucPermissionErrors.test.js 3/3)
REQ-133 ON-DEV 44e1a77bc b8612ba06 app/agent/tests/unit/c52_i43_untested_bugs_test.py 2/2
REQ-137 ON-DEV af09ea8db 5f3837216 1a6a6e12f app/backend/test/customerJargon.test.js 6/6 (+ ucPermissionErrors.test.js 3/3)
REQ-138 ON-DEV 1a6a6e12f 891ebe7fd bd599c55c app/backend/test/discoverAppAccess.test.js 10/10 (+ protectionStop.test.js 8/8)
REQ-139 ON-DEV 1a6a6e12f bd599c55c app/backend/test/firstRunMessages.test.js 4/4
REQ-140 ON-DEV 1a6a6e12f 10c0231af b8612ba06 app/frontend/test/c52I43UntestedBugs.test.mjs 4/4
NOTE: 18 of 19 rows are ON-DEV with a passing test, 1 NOT-CODE, 0 OPEN. The ledger Status column still says OPEN or LOCAL for REQ-116, 118, 119, 120, 123, 125, 128, 129, 130, 133, 138, 139 (not edited here; the coordinator decides). Live-walk status is not proven by this task.
NOTE: runs needed `npm ci` in app/backend and app/frontend and `pip install pytest sqlglot` in a venv; before that, some backend tests failed on missing modules (express, react), not on code. REQ-116 and REQ-118 tests use the agent notebook-embedded libs and passed unchanged.
App/job/dashboard/Genie space created: none.
DONE 2c9d8c836
