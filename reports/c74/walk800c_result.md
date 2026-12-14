# walk800c result (REQ-800 R01-R03, REQ-608 R03, REQ-812 R04)
Build ad377d236 on inspire-w800-c74 (my-aws, https://inspire-w800-c74-7474654331476930.aws.databricksapps.com), session 1797266725431393350, Discover run 1118181798572667 TERMINATED SUCCESS. Walk folder: walks/o800_rev2_desktop_20261214T173020Z (run 74768569973059, 1440x900 light).
R01_list PASS 1440x900 run 74768569973059: Review opened, use case list shown, 0 consoleErrors, 0 pageErrors, 0 badResponses; shot reports/c74/walk800c_shots/R01_list_desktop_light.png
R02_detail PASS 1440x900 run 74768569973059: clicked use case "Match Duplicate GL Entries", detail panel opened, 0 console errors, 0 4xx/5xx; shot R02_detail_desktop_light.png
R03_value PASS 1440x900 run 74768569973059: Recalculate, stepped through, Accept and save, Close; 0 console errors, 0 4xx/5xx; shot R03_value_desktop_light.png
REQ-608-R03 PASS 1440x900 run 74768569973059: R03_value valueCalls show 14x PUT /api/inspire/value/answers 200, no non-200 value call
R04_valuemap FAIL 1440x900 run 74768569973059 (product, REQ-812): region present, 66 points, 66 tags, 66 leaders, 43 valued bubbles, radii match 26*sqrt(v/max) within 6% (max 26.0), 0 console errors, 0 4xx/5xx; BUT shot R04_valuemap_desktop_light.png shows (a) the hover tip text is cut off at the chart's right edge ("...score 5.8, do"), the tip rect is narrower than its text (width estimate 6.4 px per char in ValueMap.jsx tw), (b) tags overlap each other in the dense cluster (UC028/UC023/UC010/UC014, UC059/UC060) and UC056 overlaps the "go/inspire score" axis title. The walk's automated R04 check does not measure tip width or tag overlap, so its own PASS was overridden by the screenshot. No code fixed (brief).
Note: fail_R02_detail_desktop_light.txt and fail_R03_value_desktop_light.txt (click timeout 20s) exist in the walk folder although results.json rows R02/R03 are PASS with no error; unexplained, quoted here, screenshots show the expected panels.
Laptop 1280x800 (walks/o800_rev2_laptop_20261214T174408Z, run 597835397070056):
R01_list PASS 1280x800 run 597835397070056: 0 console errors, 0 4xx/5xx; shot R01_list_laptop_light.png
R02_detail PASS 1280x800 run 597835397070056: use case detail opened, 0 console errors, 0 4xx/5xx; shot R02_detail_laptop_light.png
R03_value PASS 1280x800 run 597835397070056: Recalculate, Accept and save, 0 console errors, 0 4xx/5xx; shot R03_value_laptop_light.png
REQ-608-R03 PASS 1280x800 run 597835397070056: R03_value valueCalls show 9x PUT /api/inspire/value/answers 200, no non-200 value call
R04_valuemap FAIL 1280x800 run 597835397070056 (product, REQ-812): 66 points, 66 tags, 66 leaders, 62 valued bubbles, 0 console errors, 0 4xx/5xx; same defects as desktop in shot R04_valuemap_laptop_light.png: hover tip text clipped at the right edge ("...score 5.8, do"), tags overlap in the dense cluster (UC028/UC023/UC010/UC014 area, UC052 over UC022). Not fixed (brief).
Not worked on: dark theme, other Apps, R04 code fix, full CI. Skipped steps: none.
DONE 0bd7012f0
