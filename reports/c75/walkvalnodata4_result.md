Base: origin/scratch/c77_walkvalnodata3 + merge origin/dev (3c3abc2c3); add/add conflict in walkvaluenodata.mjs and its test resolved by keeping the branch versions (superset of dev's). Branch diff vs dev touches no app code, only live_walk scripts and reports.
installer_1of1 PASS the one failing test (test_starter EntryTest data_catalogs widget) is fixed by dev's fixture change now merged; local: "1 passed, 48 deselected" (uv pytest app/installer/test/test_starter.py -k data_catalogs_are_a_notebook_widget)
frontend_23of64 PASS implementChooseWords.ui.test.mjs failed in CI with a 15s waitForResponse timeout (load flake, no branch code involved); local: node --test implementChooseWords + reqAud01dDiscoverReview + w63Scale600 = tests 6, pass 6, fail 0
frontend_37of64 PASS reqAud01dDiscoverReview (hits 0!==1) and w63Scale600 (task 1005 ms vs 1000 ms limit) are CI-load timing flakes, same local run 6/6 pass; thresholds untouched; the branch changes no frontend/backend code, so the coordinator's CI rerun should be checked against dev for the same flakes
Also: node --test walkvaluenodata.test.mjs pass 8 fail 0; noCompanyNames and notebook cmp/bundle checks clean.
DONE 35cd29c13
