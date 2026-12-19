# g250 result (REQ-250)
Branch scratch/c98_g250 from origin/dev cbd61fded. Source change: none (src 0/0, tests 0/0). Nothing created on any workspace, so no D-33 cleanup owed.
Step 1: origin/dev already satisfies the row. Fix 4ad5700d2 (one companion-reads list for page, dashboard and alert; unwritten companions named) and fail-first test 63622dc3d (fx71_segment_companions_test.py) are on dev; bundle regenerated in 79e5f634c; merged by train D 3814bbfd0.
Tests on this branch (py3 venv, pytest + sqlglot): fx71_segment_companions_test.py, rc2_fix_app_fit_companions_test.py, rc2_fix_genie_companions_test.py: 14 passed.
Live proof: no new walk submitted; the earlier walk of build v1.6.2-rc.9 (f3d5c064c, which contains 4ad5700d2) on my-gcp already covers the check: segmentation use case "Segment Customers by Engagement" reached B04_open_mvp PASS and B05_mvp_page_data PASS at 1440x900 and 1280x800 (runs 469513789677060 desktop, 202629249292991 laptop; 0 console errors, 0 4xx/5xx), and the segmentation App published (inspire-live-walk-activity-2, RUNNING, deployment SUCCEEDED) with no "reads tables outside this use case" error. Source: reports/c86/c104w72r11_result.md in commit c1c844211.
Not part of REQ-250: B06_mvp_assets_green FAIL in that walk (no Dashboard or Alert delivered, cause not established); it belongs to its own row, not this one.
REQ-250 PASS 4ad5700d2 on origin/dev, 14 unit tests pass, live walk runs 469513789677060 and 202629249292991 (my-gcp, v1.6.2-rc.9 of f3d5c064c) show the App published without the outside-use-case error
DONE 2e7fa990c
