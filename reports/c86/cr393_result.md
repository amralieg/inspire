# cr393 result (REQ-393)
REQ-393 ALREADY-ON-DEV 43b998d47 app/agent/agent/app_shell/web/test/agentHidden.test.mjs: 8 pass, 0 fail (run on origin/dev 43b998d47, node 24, playwright chromium).
REQ-393 ON-DEV: the built App's top bar and avatar menu have no Agent entry for experiences agentic, both and ui; an agentic App opens on Work, not an Agent page; a deep link #/<page>/agent falls back to #/<page>/work with the page showing and no blank screen (App.jsx OLD_SECTION redirect); screenshots at 1440x900 and 1280x800 are saved by the REQ-392 tests. 0 page errors.
Earlier FAIL (a0wm1br1, e66ae79d2) is out of scope: it matched the word "Agent" in Inspire's own marketing landing top bar (LandingPage.jsx LANDING_SECTIONS), which is not a built App's Agent page. The decision covers the built App only. If Amr wants the landing section link removed too, that is a separate row.
No code change, so no APP commit, no notebook regeneration, no UI build. No App, job, alert, dashboard or Genie space created (nothing to clean up). Live walk: NOT-WALKED (the installed-build walk a0wm1br1 already showed the built-App checks passing at both viewports; the test above covers the same rows).
Note: the test title still says "AGENT_PAGE_SHOWN is false" though that constant no longer exists (REQ-506); not edited, decided test.
DONE 43b998d47
