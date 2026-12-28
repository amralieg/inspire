REQ-350 ALREADY-ON-DEV 43b998d47 app/agent/agent/app_shell/web/test/agentHidden.test.mjs, 8 pass 0 fail (node --test, local chromium; run on the tip of origin/dev)
REQ-350 ON-DEV: no Agent link in the top bar or avatar menu for experiences agentic, both and ui; a deep link to #/<page>/agent falls back to Work with no blank screen; AGENT_PAGE_SHOWN and the side rail are gone from src (REQ-506, grep AGENT_PAGE_SHOWN in app_shell/web/src: 0 hits). Existing test covers it, so no new test and no code change.
REQ-350 live walk NOT-WALKED (no code change; earlier q350r3 walk script is on dev)
DONE 43b998d47
