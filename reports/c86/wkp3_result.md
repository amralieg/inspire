# wkp3 result (my-gcp, origin/dev ac83b936b, agent v1.6.2)
D-33 step 0: listed Apps, jobs and workspace folders on my-gcp for c98-wk2, c98-wk4, c98-wk608, c98-walk445w (and underscore forms): nothing exists, nothing to delete.
Setup: dev app zip built with package-for-workspace.sh; release folder built with release.py build (assets reused from a sibling build: agent code unchanged since, only a test file differs), staged through a scratch volume, installer notebook run on serverless as run 57112856079483 (App inspire-c98-wkp3 did not exist before: no job of its service principal).
Created (D-33, delete before DONE): App inspire-c98-wkp3; schemas amrali_cat.c98_wkp3_stage, amrali_cat.c98_wkp3_inst; workspace folder c98wkp3; any dbx_inspire_ai_* job the walk creates.
REQ-628 PASS ac83b936b /#/home,/#/start wizard 1440x900,1280x800 reports/c86/wkp3_evidence/REQ-628_desktop.png,REQ-628_laptop.png (home, Get Started page, wizard: no bare visible 'Inspire', title go/inspire; walk run 945171923200611, served assets index-BJZWoJS5.js,index-BHxzpTyg.css = built dist; 0 console, 0 page errors, 0 4xx/5xx)
REQ-781 PASS ac83b936b /#/home wizard Start step 1440x900,1280x800 REQ-781_desktop.png,REQ-781_laptop.png (field defaults to 'USD $ US Dollar'; typed euro, clicked option, field shows 'EUR € Euro'; same run)
REQ-783 PASS ac83b936b wizard Start step 1440x900,1280x800 REQ-783_desktop.png,REQ-783_laptop.png (161 currencies listed; search yen, dirham, £, CHF find JPY, AED, GBP, CHF; zzzz shows 'No currency matches'; keyboard ArrowDown+Enter picks GBP; same run)
REQ-793 BLOCKED not walked yet: waiting for the install run
REQ-795 BLOCKED not walked yet: waiting for the install run
REQ-606 BLOCKED not walked yet: waiting for the install run
REQ-445 BLOCKED not walked yet: waiting for the install run
WAITING 471133071063314 REQ-795 rerun after revoking the App's catalog-wide read on the fixture catalog, plus laptop wizard journey run 534876430824268 for REQ-606; then walk 793/445 verdicts and D-33 cleanup
