J01_home PASS desktop(1440x900) light: Home page; console 0, 4xx/5xx 0; shot shots/J01_home_desktop_light.png
J02_getstarted PASS desktop(1440x900) light: Get Started opens the Start page; console 0, 4xx/5xx 0; shot shots/J02_getstarted_desktop_light.png
W01_start PASS desktop(1440x900) light: Start New Discovery wizard: Start step; console 0, 4xx/5xx 0; shot shots/W01_start_desktop_light.png
W02_path PASS desktop(1440x900) light: Wizard: Path step (Discover use cases from data); console 0, 4xx/5xx 0; shot shots/W02_path_desktop_light.png
W03_data PASS desktop(1440x900) light: Wizard: Data step, Let me choose, pick 4 tables; console 0, 4xx/5xx 0; shot shots/W03_data_desktop_light.png
W04_classify PASS desktop(1440x900) light: Wizard: Classify step; console 0, 4xx/5xx 0 (note: failedRequests ['POST /api/run/check net::ERR_ABORTED'], an aborted in-flight check on step change, no 4xx/5xx, console clean); shot shots/W04_classify_desktop_light.png
W05_links PASS desktop(1440x900) light: Wizard: Links step; console 0, 4xx/5xx 0; shot shots/W05_links_desktop_light.png
W06_filters PASS desktop(1440x900) light: Wizard: Filters step; console 0, 4xx/5xx 0 (note: failedRequests ['POST /api/run/check net::ERR_ABORTED'], an aborted in-flight check on step change, no 4xx/5xx, console clean); shot shots/W06_filters_desktop_light.png
W07_domains PASS desktop(1440x900) light: Wizard: Domains step (waits for grouping); console 0, 4xx/5xx 0; shot shots/W07_domains_desktop_light.png
W08_review PASS desktop(1440x900) light: Wizard: Review and start (merge to one run); console 0, 4xx/5xx 0; shot shots/W08_review_desktop_light.png
W09_launch PASS desktop(1440x900) light: Wizard: Start launches the Discover run; console 0, 4xx/5xx 0; shot shots/W09_launch_desktop_light.png
M01_monitor PASS desktop(1440x900) light: Monitor of the launched run; console 0, 4xx/5xx 0; shot shots/M01_monitor_desktop_light.png
W-rows evidence: build dev 6b630852a (v1.6.2-rc.9) assets index-PFn3LyBg.js index-DW2VG1eW.css ImplementWizard-DhFHSPka.css; App https://inspire-c94-walkchip67-8259555029405006.gcp.databricksapps.com; Discover start walk run 284411686196744 SUCCESS on my-gcp; shots in workspace folder .../inspire-install-c94-walkchip67/walks/disc3_20261216T063414Z/shots. Launched session 1797402974122615216, Discover job run 452248562347254.
W-rows NOT COVERED: laptop viewport 1280x800 (journey.mjs start ran desktop only); will be re-run only if budget allows.
B01 WAITING Build MVP: Discover job run 452248562347254 (my-gcp) still RUNNING at +1 min; session 1797402974122615216. Next: when SUCCESS run mvp.mjs --session 1797402974122615216 via submit_walk.py (--base /Workspace/...), then walkhighb_gen.mjs, then D-33 cleanup (all assets from walkchip67 result).
NOT WORKED ON: Build MVP, chips, cleanup (all pending the Discover run).
WAITING 452248562347254 my-gcp
