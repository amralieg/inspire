REQ-812-D1 FIXED tooltip sized to its measured text, clamped inside the plot, flips below its point when no room above; built on earlier attempt scratch/c75_fix812b (merged, reviewed sound); test/ui/req812ValueMapTipTags.ui.test.mjs fails on origin/dev source at 1440x900 and 1280x800, passes after
REQ-812-D2 FIXED tag placement rings extend to chart height, boxes sized for the widest sans font; same test, 40-point dense cluster, no two tag boxes intersect at both viewports; c66Wave812Labels 7 cases pass
REQ-812-CLOSING-GREP placeTags/valueMapTags/data-map-tip used only by ValueMap.jsx (src); no other chart shares the code
REGRESSION PASS req511ValueMap.ui 4/4, noCompanyNames 9/9, npm run build ok (dist rebuilt and committed), bundle-agent-notebook no diff
WALK NOT RUN (non-goal)
DONE bf1d68bc29
