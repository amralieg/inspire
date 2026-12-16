R01 PASS cherry-pick of 5bd43ee1e on fix/c91_propose2 (from origin/dev); no report files or wait_h.txt brought in.
R02 PASS one shared helper app/backend/lib/modelJson.js (jsonObjectsIn, lastJsonObject) used by docTranslate, scopeDomains, wizPlanRoutes; closing grep for "indexOf('{')|lastIndexOf('}')|objectsIn(" in app/backend/lib shows only modelJson.js. Copy in docTranslate deleted.
R03 PASS test/wizPlanSortMultiObject.test.js (plan/sort multi-object reply; fails on origin/dev wizPlanRoutes: 1 fail, passes now; plus a must-keep 502 case).
R04 PASS local: wizPlanSortMultiObject, scopeDomains, r593DataSort 11/11; noCompanyNames 9/9; notebook cmp ok, bundle leaves no diff. c65Wk3Vibe/c24BDocs/c28Vibe cannot load locally (express not installed; same on base): coordinator CI covers them; readTranslations checked by hand (multi-object and cut-off replies).
Lines (src): +34 -46 vs the cherry-pick (modelJson +31 -16, docTranslate +3 -30); tests: +40 -0 (new file). Created apps/jobs/alerts: none.
DONE 7e468278a
