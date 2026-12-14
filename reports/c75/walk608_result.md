BUILD origin/dev 82d019cfd (agent v1.6.2-rc.9 stamp), installed through the workspace installer offline on scratch App inspire-c76-walk608 (my-gcp), installer job run 335903261747540 SUCCESS, App RUNNING; no job of its service principal was running before the install (App did not exist).
DEFAULTS PASS 1440x900 serverless walk run 319408338273113: /api/defaults build.sha 82d019cfd92f52fcab600f0dd3541521819dceae, envSkipsSetupWizard true, served bundle index-CJWa6a3o.js is in the dev frontend/dist; 0 console errors, 0 4xx/5xx; shot walk608_shots/DEFAULTS_desktop.png
PROBE run 21990050756927 (serverless, in-repo uiFlowProbe.js, light theme, 1440x900 "desktop" and 1280x800 "laptop", walk script app/scripts/live_walk/walk608.mjs); every row 0 console errors, 0 page errors, 0 4xx/5xx; per-row counts in walk608_probe_results.json, shots walk608_shots/<id>_<viewport>.png
HOME PASS home 1440x900 and 1280x800: hiddenChoices 0, plainChoices 0, smallTargets 0, lowContrast 0, 1 primary (clicked: opened #/home)
START PASS start (runs list) both viewports: all counts 0, 1 primary (opened #/start)
W01 PASS wizard step Start both viewports: all counts 0, 1 primary (clicked Start New Discovery)
W02 PASS wizard step Path both viewports: all counts 0, 1 primary (typed a business name, clicked Next)
W03 PASS wizard step Choose data both viewports: all counts 0, 1 primary (picked Discover path, clicked Next)
LAUNCH PASS(hiddenChoices) launch 1440x900: hiddenChoices 0, smallTargets 2 ("Show the missing grant" 141x16, twice); 1280x800: all counts 0
GENDATA PASS(hiddenChoices) generate-data both viewports: hiddenChoices 0, smallTargets 1 ("Back" 53x20)
RUNS PASS(hiddenChoices) runs both viewports: hiddenChoices 0, smallTargets 1 ("Discovery cost: show the hours" 58x16), primaries 2 (1440x900) and 3 (1280x800) on an App with no runs
DEMO-START FAIL both viewports: hiddenChoices 1: ShowcaseBar.jsx native select "Choose a demo" with 3 options (select(3): Retail and supply chain | NYC Taxi Operations | TPC-DS Retail); also 2 filled primaries, wrapped 12 and duplicates 2 at 1280x800
DEMO-MONITOR FAIL both viewports: same hiddenChoices 1 (demo bar select); primaries 2
DEMO-REVIEW FAIL both viewports: same hiddenChoices 1; primaries 2; at 1280x800 also hiddenUnderFooter 1, wrapped 32, duplicates 4
DEMO-BUILD FAIL both viewports: same hiddenChoices 1; primaries 2
DEMO-RUN FAIL both viewports: same hiddenChoices 1; primaries 2; wrapped 17 at 1280x800
ROOT-CAUSE DEMO-* hiddenChoices: app/frontend/src/components/ShowcaseBar.jsx:20 renders the 3-demo switcher as a <select>. Closing grep: git grep "<select" in frontend/src finds it plus 8 other files, but only this one is hit on these pages. NOT FIXED: decided test frontend/test/ui/showcaseBundles.ui.test.mjs (lines 322, 357, 382) requires role combobox "Choose a demo" with option elements and selectOption, so turning it into cards needs a decided-test change (not mine to make); the coordinator decides (cards with icon at least 56 px, or add "Demo switcher" to POPUP_ALLOW with REQ id of showcaseBundles).
NOT WORKED ON: Review, Monitor, Build of a real run (no finished run on this App: no Discover run launched, no cost approved); wizard steps Data, Classify, Links, Filters, Domains, Review; dark theme; the 150 individual finding rows; Results/Value dialogs. themeContrast.test.js and d6RunPlans.test.js not run (no code changed).
NO CODE CHANGED: only app/scripts/live_walk/walk608.mjs and defaults608.mjs added (walk608.mjs reads the probe copied next to it as probe608.mjs from frontend/test/ui/support/uiFlowProbe.js at submit time).
DONE d583780a9
