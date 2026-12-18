# q095r1 result (REQ-095, continues q095)
REQ-095 FIXED-ON-DEV: origin/dev already satisfies the row. Source change c5fda48ab / 7a5d62abd (ChoosePage panel closes on click, not mousedown), dist rebuilt e73a027b0, merged d9c02c675; fail-first UI test "REQ-095 Value across runs sits above the all-runs stats..." in app/frontend/test/ui/start.ui.test.mjs. No new code fix needed.
Live proof: scratch App inspire-c98-q095 on my-aws, build v1.6.2-rc.9 dry-run of branch scratch/c98_q095 = dev 8764cb719, installer run 640022501332855 SUCCESS. Walk script app/scripts/live_walk/walk095.mjs (1440x900 and 1280x800).
Created for D-33 cleanup: App inspire-c98-q095, workspace folder /Users/<me>/c98q095, walks folder c98q095walks, walk job runs.
REQ-095_desktop PASS 1440x900, build v1.6.2-rc.9 (dev 8764cb719), App https://inspire-c98-q095-7474654331476930.aws.databricksapps.com, walk run 61153347241695 my-aws: Value across runs above all-runs stats, stats collapse/expand, 0 console errors, 0 page errors, no 4xx/5xx; shot shots/REQ-095_desktop.png
REQ-095_laptop PASS 1280x800, same build and App, run 61153347241695 my-aws, 0 console errors, no 4xx/5xx; shot shots/REQ-095_laptop.png
Cleanup (D-33): App inspire-c98-q095 deleted (state DELETING at check), folders c98q095 and c98q095walks deleted, no q095 jobs left on my-aws. Not verified in results.json: served asset hash (walk script reported PASS only).
DONE 49f9556a3
