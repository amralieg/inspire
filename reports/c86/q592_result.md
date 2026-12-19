# q592 result (REQ-592)

REQ-592 already on origin/dev: agent cache (c40_prompt_cache_test.py), backend figures (runPlans.js), cache line on Runs and Monitor (runPlanClient.js promptCacheText). Earlier live PASS: reports/c86/c104w48r2_result.md (my-gcp, build 01c6a9641, walk run 872583847481110, commit 0425d5be9). MonitorPage.jsx gating of the cache line changed since (sessionOpen), so the walk is repeated on current dev 11d51e68a.

Install: dry-run release v1.6.2-rc.8-dry from 11d51e68a, profile my-adp (my-aws is paused for walks), scratch App inspire-c98-q592, installer run 383848675795513 submitted 03:23Z.
D-33 cleanup list: App inspire-c98-q592; workspace folder /Users/<me>/c98-q592-install; schema created by installer in the scratch catalog.

WAITING 383848675795513 my-adp when the installer run is TERMINATED:SUCCESS and App inspire-c98-q592 is RUNNING, launch a discovery session on a small schema, then walk the Prompt cache line (data-prompt-cache) at 1440x900 and 1280x800 with submit_walk.py --base /Workspace/..., then D-33 cleanup
