REQ-470 FIXED-ON-DEV 92c9a45ed origin/dev already holds the REQ-470 fixes (3b9344b4e long names wrap in Your filters, blank-role sponsor blocks Get Started; journey tests ab4469991, 375a3e3b7, d972e3f91). No new code change needed.
LOCAL journeyFilters + journeyDataManagement + journeyStrategy ui tests on 92c9a45ed: 30 pass, 0 fail (mocked backend, both viewports).
INSTALL PASS scratch App inspire-c98-q470 on my-uae, dry-run build v1.6.2-rc.7 from 92c9a45ed, installer run 646990091003795 SUCCESS, App RUNNING.
WALK-DATAMGMT-STRATEGY NOT-RUN no existing live walk script covers Data Management or Strategy; only the mocked journey tests above prove them so far. Not claimed as PASS.
CLEANUP PENDING App inspire-c98-q470, schema <scratch catalog>.c98_q470_fx (4 tables), walk job runs; delete after the walk is read (D-33).
W03_data PASS 1440x900 run 591098965277552 my-uae App inspire-c98-q470 build v1.6.2-rc.7 (92c9a45ed), assets index-BWby2VSo.js; clicked Let me choose, expanded wgen2_scratch.c98_q470_fx, ticked 4 tables; 0 console errors, 0 4xx/5xx; shot shots/W03_data_desktop_light.png
W06_filters PASS 1440x900 run 591098965277552 my-uae; Filters step, Set filters by hand, region 'is not West' chip in Your filters (1), name q470, long names wrap; 0 console errors, 0 4xx/5xx (only POST /api/run/check ERR_ABORTED on step change, no response); shot shots/W06_filters_desktop_light.png
W03_data/W06_filters 1280x800 PENDING run 558717806007761 my-uae (journey.mjs --vp laptop); first run covered desktop only
WAITING 558717806007761 my-uae read results.json and shots of q470_20261218T143520Z in the walk folder, record W03_data and W06_filters at 1280x800, then delete App inspire-c98-q470, schema c98_q470_fx and run-created assets (D-33)
