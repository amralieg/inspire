# walkdevr1c (REQ-574, REQ-620), my-gcp
Finding: journey_docs.mjs ignored --vp, so desktop run 934949311273244 and laptop run 441541361988799 were identical: D01-D05 rows (34 rows, 21 D plus M) at 1440x900 desktop/light, M rows at laptop 1280x800 and phone 390x844, light and dark. Confirmed from results.json and PNG sizes (D02 shot 1440x900 in both runs, M01 laptop shot 1280x800). All 41 rows per run PASS, console errors 0, 4xx/5xx 0 on every row.
Fix: --vp now sets the main (write) cell viewport; test app/scripts/live_walk/test/viewportArg.test.mjs fails before (import missing) and passes after (3/3); commit on scratch/c93_walkdevr1c, pre-push checks (noCompanyNames 9/9, notebook cmp, bundle no diff) clean. Closing grep: no `newCtx('desktop'` left in journey_docs.mjs.
Re-run at 1280x800: run 685820050031026 (--vp laptop, results walks/w91d_docs_laptop2_20261216T051857Z).
D02_overall_wizard/D02_overall_make PASS desktop 1440x900, run 934949311273244 (also 441541361988799), App https://inspire-c91-walkdevr1-8259555029405006.gcp.databricksapps.com build origin/dev 311138b66, shots walks/w91d_docs_desktop_20261216T045818Z/shots/D02_*_desktop_light.png; 1280x800 pending run 685820050031026
D03_single_wizard/D03_single_make PASS desktop 1440x900, run 934949311273244, shots .../shots/D03_*_desktop_light.png; 1280x800 pending run 685820050031026
D04_list, D04_dl01-D04_dl11 PASS desktop 1440x900 (11 downloads, size and magic bytes checked), run 934949311273244, shots .../shots/D04_*_desktop_light.png; 1280x800 pending run 685820050031026
D0501-D0504_view PASS desktop 1440x900, run 934949311273244, shots .../shots/D0501-D0504_view_desktop_light.png; 1280x800 pending run 685820050031026
REQ-574 PASS at desktop 1440x900 (run 934949311273244); 1280x800 write rows pending run 685820050031026 (M rows already PASS at laptop and phone in both runs)
REQ-620 PASS at desktop 1440x900 (same run); 1280x800 pending run 685820050031026
NOT DONE: D-33 cleanup waits for run 685820050031026 (it needs the App): App inspire-c91-walkdevr1 and its Discover job; folders inspire-install-c91-walkdevr1 and walks/w91d_*; serverless jobs 219551744106483 and the cp zip job; schema amrali_cat.c91_walkdevr1_fx; revoke grants to App SP 5ed4693b and walk SP e02e9294. Nothing deleted yet.
NEXT: when 685820050031026 ends, read results.json D rows at 1280x800 (shot size check), then run the D-33 cleanup above, append rows, end with DONE.
WAITING 685820050031026 read its results.json (D rows at 1280x800), then D-33 cleanup
