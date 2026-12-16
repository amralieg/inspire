# walk608c (REQ-608 review walks read, D-33 cleanup), my-gcp, App inspire-c93-walk608b, build a996f3f15, session 1797400365905556775
R01_list PASS desktop 1440x900 run 334406606619238 (task 662774132968749), shot R01_list_desktop_light.png, 14 use cases listed, 0 console errors, 0 page errors, 0 4xx/5xx, 65 s
R01_list PASS laptop 1280x800 run 874510331882156 (task 1049494763144176), shot R01_list_laptop_light.png, 14 use cases listed, 0 console errors, 0 page errors, 0 4xx/5xx, 65 s
R02_detail PASS desktop run 334406606619238, shot R02_detail_desktop_light.png, opened "Ask Sales Questions Across Orders", 0 console errors, 0 4xx/5xx, 43 s
R02_detail PASS laptop run 874510331882156, shot R02_detail_laptop_light.png, same use case, 0 console errors, 0 4xx/5xx, 29 s
R03_value PASS desktop run 334406606619238, shot R03_value_desktop_light.png, 0 console errors, 0 4xx/5xx, 33 s; clicked Edit value (no row offered "Calculate value": rowsOfferingCalculate=0, Discover already valued all 14) -> Recalculate -> stepped through the wizard (Next) -> Accept and save -> Close; value saved (before: $49.5K, 60% share of $82.5K); value API calls all 200 (case-plan, preview, answers PUT, run-review, scope)
R03_value PASS laptop run 874510331882156, shot R03_value_laptop_light.png, 0 console errors, 0 4xx/5xx, 30 s; same clicks; before $48K of $80K at 60%; value saved, all value calls 200
Caveat on C94-R03-VALUE-CLICK: the failing click is the row-level "Calculate value" button. This walk never clicked it (button absent, rows already valued); it reached the same wizard through Edit value -> Recalculate. The Calculate value button path is NOT proven here.
CLEANUP (D-33), each verified by a follow-up read:
- App inspire-c93-walk608b deleted (apps get: does not exist). Its CAN_USE for walk SP went with it; my explicit apps update-permissions revoke did not remove it (call returned the unchanged list), the delete did.
- Job 171926915363935 deleted (jobs get: does not exist)
- Folder /Users/amr.ali@databricks.com/inspire-install-c93-walk608b deleted
- Folders walks/w608b_start_20261216T055047Z, walks/w608b_rev_desktop_20261216T061043Z, walks/w608b_rev_laptop_20261216T061102Z deleted by exact name
- /Shared/inspire-c93-walk608b deleted
- Schemas amrali_cat_02.c93_walk608b_tmp and amrali_cat_02.c93_walk608b_fx dropped (schemas list: 0 matches)
- USE_CATALOG on amrali_cat_02 revoked for App SP e6f0ac84 and walk SP e02e9294 (grants get: neither lists USE_CATALOG; their other catalog privileges were not added by walk608b and were left); USE_SCHEMA and SELECT on c93_walk608b_fx revoked for both (schema then dropped)
- No other asset created by this session; inspire-live-walk-sales untouched; nothing deleted by pattern. Skipped: none.
DONE a8176684a
